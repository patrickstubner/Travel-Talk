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
      // R3 (#61): pages reach services through hooks. Practice keeps its session
      // flow, so it stays on warn until R5.
      name: 'pages-use-hooks',
      severity: 'error',
      from: { path: '^src/pages/', pathNot: '(\\.test\\.tsx?$|/Practice\\.tsx$)' },
      to: { path: '^(src/(audio|storage|pitch)/|content/)' },
    },
    {
      name: 'pages-use-hooks-practice',
      severity: 'warn',
      from: { path: '^src/pages/Practice\\.tsx$' },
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
