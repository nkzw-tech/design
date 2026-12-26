import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseRecords } from '../dist/mockup-model.js';

const limit = 4 * 1024 * 1024;

function readPage(file) {
  const html = readFileSync(file, 'utf8');
  if (!html.includes('nkzw-mockup-server')) {
    throw Error(
      'Rebuild the standalone HTML with a version of MockupWorkspace that supports local saves.',
    );
  }
  // Only the served copy opts in. Opening the original file still works offline.
  const marker = '<meta name="nkzw-mockup-server" content="local">';
  return html.replace(
    /^(?:\s*<!doctype[^>]*>)?(?:\s*<html\b[^>]*>)?(?:\s*<head\b[^>]*>)?/i,
    (start) => start + marker,
  );
}

function parseExport(text) {
  const data = JSON.parse(text);
  if (data?.schema !== 1 || typeof data.review !== 'string' || !Array.isArray(data.decisions)) {
    throw Error('Expected an Apollo review export.');
  }
  return {
    decisions: data.decisions,
    records: parseRecords(data.records),
    review: data.review,
    schema: 1,
  };
}

function version(text) {
  return '"' + createHash('sha256').update(text).digest('hex') + '"';
}

function readDecisions(file) {
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) {
    return { data: null, etag: version('null') };
  }
  if (!stat.isFile()) {
    throw Error('Expected a regular decisions file.');
  }
  const text = readFileSync(file, 'utf8');
  return { data: parseExport(text), etag: version(text) };
}

function save(file, data) {
  const text = JSON.stringify(data, null, 2) + '\n';
  const temp = file + '.' + randomUUID();
  try {
    writeFileSync(temp, text, { flag: 'wx', mode: 0o600 });
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
  return version(text);
}

export async function serveMockup(args) {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args,
    options: { port: { default: '0', type: 'string' } },
  });
  const port = Number(values.port);
  if (
    positionals.length !== 1 ||
    !/\.html?$/i.test(positionals[0]) ||
    !Number.isInteger(port) ||
    port < 0 ||
    port > 65_535
  ) {
    throw Error('Usage: pnpx @nkzw/design mockup <review.html> [--port <number>]');
  }
  const page = resolve(positionals[0]);
  const file = page.replace(/\.html?$/i, '.decisions.json');
  readPage(page);
  readDecisions(file);

  const server = createServer(async (req, res) => {
    const reply = (status, body, type = 'text/plain') => {
      res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' });
      res.end(body);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const host = '127.0.0.1:' + req.socket.localPort;
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host)
    ) {
      return reply(403);
    }
    try {
      if (req.url === '/' && req.method === 'GET') {
        return reply(200, readPage(page), 'text/html');
      }
      if (req.url !== '/_nkzw/decisions') {
        return reply(404);
      }
      if (req.method === 'GET') {
        const { data, etag } = readDecisions(file);
        res.setHeader('ETag', etag);
        return reply(200, JSON.stringify(data), 'application/json');
      }
      if (req.method !== 'PUT') {
        return reply(405);
      }
      if (
        req.headers.origin !== 'http://' + host ||
        req.headers['content-type'] !== 'application/json'
      ) {
        return reply(403);
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > limit) {
          return reply(413);
        }
        chunks.push(chunk);
      }
      let next;
      try {
        next = parseExport(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return reply(400);
      }
      // No await between comparing the current file and replacing it.
      const { data, etag } = readDecisions(file);
      if (req.headers['if-match'] !== etag || (data && data.review !== next.review)) {
        return reply(412);
      }
      res.setHeader('ETag', save(file, next));
      return reply(204);
    } catch (error) {
      console.error(error.message);
      return reply(500);
    }
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  console.log('Review http://127.0.0.1:' + server.address().port + '/');
  console.log('Decisions ' + file);
  return server;
}
