// @ts-check
import { defineConfig } from 'astro/config';

import sanity from '@sanity/astro';

// https://astro.build/config
export default defineConfig({
  site: 'https://sadan.no',
  integrations: [
    sanity({
      projectId: 'p2wg41j3',
      dataset: 'production',
      useCdn: false, // for static builds
    }),
  ],
});
