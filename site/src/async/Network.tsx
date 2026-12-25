import { SegmentedControl, Select, Switch } from '@nkzw/design';
import { Scrubber } from '@nkzw/design/scrubber';
import { WaveformIcon } from '@phosphor-icons/react/Waveform';
import { createContext, useContext, useOptimistic, useState, type ReactNode } from 'react';

const defaults = { delay: 1200, offline: false, response: 'Success' };
const responses = ['Success', 'Failure', 'Random'].map((value) => ({ label: value, value }));
const Settings = createContext({ ...defaults, change: (_: Partial<typeof defaults>) => {} });

export function Simulation({ children }: { children: ReactNode }) {
  const [settings, set] = useState(defaults);
  function change(patch: Partial<typeof defaults>) {
    set((previous) => ({ ...previous, ...patch }));
  }
  return <Settings value={{ ...settings, change }}>{children}</Settings>;
}

export function Network({ compact = false }: { compact?: boolean }) {
  const { change, delay, offline, response } = useContext(Settings);
  const choose = (response: string) => change({ response });
  return (
    <div aria-label="Simulated network" className="asyncNetwork" role="group">
      {!compact && (
        <strong>
          <WaveformIcon aria-hidden size={20} weight="bold" />
          Network
        </strong>
      )}
      <div className="latency">
        Latency{' '}
        <Scrubber
          label="Latency"
          max={3000}
          min={0}
          onChange={(delay) => change({ delay })}
          pixelsPerStep={5}
          step={100}
          unit=" ms"
          value={delay}
        />
      </div>
      {compact ? (
        <Select aria-label="Response" onChange={choose} value={response}>
          {responses.map(({ value }) => (
            <option key={value}>{value}</option>
          ))}
        </Select>
      ) : (
        <SegmentedControl label="Response" onChange={choose} options={responses} value={response} />
      )}
      <Switch checked={offline} label="Offline" onChange={(offline) => change({ offline })} />
    </div>
  );
}

type Status = 'idle' | 'pending' | 'offline' | 'saved' | 'failed';

// Each example owns its committed value. Only the simulated connection is shared.
export function useRequest<T>(initial: T) {
  const { delay, offline, response } = useContext(Settings);
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<Status>('idle');
  const [request, preview] = useOptimistic({ delay, status });
  async function save(next: T) {
    preview({ delay, status: 'pending' });
    if (offline) {
      setStatus('offline');
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
    const ok = response === 'Success' || (response === 'Random' && Math.random() >= 0.5);
    if (ok) {
      setValue(next);
    }
    setStatus(ok ? 'saved' : 'failed');
    return ok;
  }
  async function commit(next: T) {
    await save(next);
  }
  return { commit, request, save, value };
}

export function Result({
  children,
  optimistic = false,
  request: { delay, status },
}: {
  children: ReactNode;
  optimistic?: boolean;
  request: { delay: number; status: Status };
}) {
  const names = {
    failed: optimistic ? 'Rolled back' : 'Request failed',
    idle: 'Saved value',
    offline: 'Offline',
    pending: 'Saving…',
    saved: 'Saved',
  };
  return (
    <div className="asyncResult" data-step={status} role="status">
      <span>{names[status]}</span>
      <strong>{children}</strong>
      {status === 'pending' && (
        <div className="asyncProgress" style={{ animationDuration: delay + 'ms' }} />
      )}
    </div>
  );
}
