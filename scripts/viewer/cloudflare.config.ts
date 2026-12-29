import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'zudo-pgen-tool',
    compatibilityDate: '2026-12-01',
    workersDev: false,
    previewUrls: false,
    assets: { notFoundHandling: 'none' },
  },
});
