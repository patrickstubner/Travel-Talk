/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'domain-is-leaf',
      severity: 'error',
      from: { path: '^src/domain' },
      to: { path: '^(src|content)/', pathNot: '^src/domain' },
    },
    {
      name: 'content-data-only-domain',
      severity: 'warn',
      from: { path: '^content/' },
      to: { path: '^src/', pathNot: '^src/domain' },
    },
    {
      name: 'services-no-ui',
      severity: 'warn',
      from: { path: '^src/(storage|audio|pitch|srs|content|pwa|i18n)/' },
      to: { path: '^src/(app|hooks|components|pages)/' },
    },
    {
      name: 'storage-no-audio',
      severity: 'error',
      from: { path: '^src/storage/' },
      to: { path: '^src/(audio|pitch)/' },
    },
    {
      name: 'content-no-audio',
      severity: 'warn',
      from: { path: '^src/content/' },
      to: { path: '^src/(audio|pitch)/' },
    },
    {
      name: 'components-are-dumb',
      severity: 'warn',
      from: { path: '^src/components/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^(src/(audio|storage|pitch|srs|content)/|content/)' },
    },
    {
      // R6 (#64). The data folder is reached through src/content/queries.ts.
      name: 'ui-no-content-data',
      severity: 'error',
      from: { path: '^(src/pages/|src/components/|src/exercises/[^/]+/View\\.tsx$)' },
      to: { path: '^content/' },
    },
    {
      // R3 (#61) made this an error. R5 (#63) includes Practice: the page
      // reaches audio, storage and pitch only through hooks.
      name: 'pages-use-hooks',
      severity: 'error',
      from: { path: '^src/pages/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^(src/(audio|storage|pitch)/|content/)' },
    },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(\\.test\\.tsx?$|^e2e/)' },
  },
}
