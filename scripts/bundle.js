import { build } from 'vite-plus';
export async function bundle(entry, name, plugins = []) {
  const result = await build({
    build: {
      lib: { entry, formats: ['iife'], name },
      write: false,
    },
    configFile: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
    plugins,
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const css = output.find((file) => file.fileName.endsWith('.css')).source;
  const script = output
    .find((file) => file.type === 'chunk')
    .code.replaceAll('</script', String.raw`<\/script`);
  return { css, script };
}
