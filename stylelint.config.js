/** @type {import('stylelint').Config} */
export default {
  plugins: ['stylelint-plugin-logical-css'],
  rules: {
    'logical-css/require-logical-properties': true,
    'logical-css/require-logical-keywords': true,
  },
  ignoreFiles: ['dist/**', 'prototype/**', 'node_modules/**'],
}
