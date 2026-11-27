/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-no-ui',
      comment: 'Domain layer should not import UI or framework-specific libraries',
      severity: 'error',
      from: { path: '^src/domain' },
      to: {
        path: [
          '^src/presentation',
          '^react',
          '^react-native',
          '^expo',
          '^@supabase'
        ]
      }
    },
    {
      name: 'data-no-presentation',
      comment: 'Data layer should not import Presentation layer',
      severity: 'error',
      from: { path: '^src/data' },
      to: { path: '^src/presentation' }
    },
    {
      name: 'no-direct-supabase-in-presentation',
      comment: 'Presentation layer should not call Supabase directly. Use Domain Use Cases.',
      severity: 'error',
      from: { path: '^src/presentation' },
      to: { path: '^@supabase' }
    }
  ],
  options: {
    doNotFollow: {
      path: 'node_modules'
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json'
    }
  }
};
