import { preview } from 'vite-plus';

// Start a single production Void worker before workers in both engines navigate to it.
export default async function startSite() {
  const cwd = process.cwd();
  try {
    process.chdir('site');
    const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
    process.env.APOLLO_PREVIEW_URL = server.resolvedUrls.local[0];
    return () => server.close();
  } finally {
    process.chdir(cwd);
  }
}
