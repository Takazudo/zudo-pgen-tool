import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'zudo-pgen-tool',
    compatibilityDate: '2026-12-01',
    domains: ['zudo-pgen-tool.zudolab.dev'],
    workersDev: false,
    previewUrls: false,
    assets: { notFoundHandling: 'none' },
  },
});
