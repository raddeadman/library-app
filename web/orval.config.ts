import { defineConfig } from 'orval'

export default defineConfig({
  api: {
    input: '../api/docs/openapi.json',
    output: {
      mode: 'tags-split',
      target: 'src/lib/api/generated',
      schemas: 'src/lib/api/generated/models',
      client: 'react-query',
      httpClient: 'fetch',
      mock: false,
      clean: true,
      override: {
        mutator: {
          path: 'src/lib/custom-fetch.ts',
          name: 'customFetch',
        },
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
})
