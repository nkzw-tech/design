import { defineConfig } from 'vite-plus';
import { site } from './docs.config.ts';

export default defineConfig({ base: new URL(site.url).pathname });
