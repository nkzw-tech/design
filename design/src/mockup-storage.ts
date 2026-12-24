import { useEffect, useState } from 'react';
import { parseRecords, readExport, type MockupReview, type Records } from './mockup-model.js';

type Snapshot = {
  loading?: boolean;
  problem?: 'conflict' | 'offline';
  records: Records;
  warning?: string;
};

// A shared review keeps the last unsent edit until the server acknowledges that exact snapshot.
class ReviewStore {
  private key: string;
  private version?: string;
  private dirty = false;
  private writing = false;
  private timer?: ReturnType<typeof setTimeout>;
  private notify: (snapshot: Snapshot) => void = () => {};
  snapshot: Snapshot;
  constructor(
    private review: MockupReview,
    private endpoint?: string,
  ) {
    this.key = 'nkzw.mockups.' + review.id + '.v1' + (endpoint ? ':' + endpoint : '');
    this.snapshot = { loading: !!endpoint, records: {} };
    try {
      const saved = localStorage.getItem(this.key);
      if (saved) {
        const { dirty, records, version } = JSON.parse(saved);
        this.snapshot.records = parseRecords(records);
        this.version = version;
        this.dirty = !!dirty;
      }
    } catch {
      this.snapshot.warning = 'Couldn’t read the draft. Export decisions before leaving.';
    }
  }
  private update(patch: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.notify(this.snapshot);
  }
  private cache() {
    try {
      localStorage.setItem(
        this.key,
        JSON.stringify({
          dirty: this.dirty,
          records: this.snapshot.records,
          version: this.version,
        }),
      );
    } catch {
      this.update({ warning: 'Couldn’t save the draft. Export decisions before leaving.' });
    }
  }
  connect(notify: (snapshot: Snapshot) => void) {
    this.notify = notify;
    const controller = new AbortController();
    if (this.endpoint) {
      void this.load(false, controller.signal);
    }
    return () => {
      controller.abort();
      this.notify = () => {};
    };
  }
  async load(discard = false, signal?: AbortSignal) {
    if (!this.endpoint) {
      return;
    }
    this.update({ loading: true });
    try {
      const response = await fetch(this.endpoint, { cache: 'no-store', signal });
      const version = response.headers.get('etag');
      if (!response.ok || !version) {
        throw Error();
      }
      const data = await response.json();
      const records = data === null ? {} : readExport(this.review, data);
      if (signal?.aborted) {
        return;
      }
      if (
        !discard &&
        this.dirty &&
        this.version !== version &&
        JSON.stringify(records) !== JSON.stringify(this.snapshot.records)
      ) {
        this.update({ loading: false, problem: 'conflict' });
        return;
      }
      if (discard || !this.dirty || this.version !== version) {
        this.version = version;
        this.dirty = false;
        this.update({ records });
        this.cache();
      }
      this.update({ loading: false, problem: undefined });
      if (this.dirty) {
        void this.flush();
      }
    } catch {
      if (!signal?.aborted) {
        this.update({ loading: false, problem: 'offline' });
      }
    }
  }
  edit(records: Records) {
    if (this.snapshot.loading) {
      return;
    }
    this.dirty = !!this.endpoint;
    this.update({ records });
    this.cache();
    clearTimeout(this.timer);
    if (this.endpoint) {
      this.timer = setTimeout(() => void this.flush(), 200);
    }
  }
  private async flush() {
    if (this.writing || !this.endpoint || !this.version || this.snapshot.problem || !this.dirty) {
      return;
    }
    this.writing = true;
    try {
      while (this.dirty && this.version) {
        const { records } = this.snapshot;
        const result: Response = await fetch(this.endpoint, {
          body: JSON.stringify({ records, review: this.review.id, schema: 1 }),
          headers: { 'Content-Type': 'application/json', 'If-Match': this.version },
          method: 'PUT',
        });
        if (result.status === 412) {
          this.update({ problem: 'conflict' });
          return;
        }
        const version = result.headers.get('etag');
        if (!result.ok || !version) {
          throw Error();
        }
        this.version = version;
        this.dirty = records !== this.snapshot.records;
        this.cache();
      }
    } catch {
      this.update({ problem: 'offline' });
    } finally {
      this.writing = false;
    }
  }
}

export function useReviewStore(review: MockupReview, endpoint?: string) {
  const [store] = useState(() => new ReviewStore(review, endpoint));
  const [snapshot, setSnapshot] = useState(store.snapshot);
  useEffect(() => store.connect(setSnapshot), [store]);
  return { store, ...snapshot };
}
