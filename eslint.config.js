import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'

export default tseslint.config(
  {
    ignores: ['dist/**', 'dev-dist/**', 'public/**', 'node_modules/**', 'coverage/**', 'docs/screenshots/**', 'prototype/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-console': ['error', { allow: ['error'] }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='eval']",
          message: 'eval ist verboten.',
        },
        {
          selector: "MemberExpression[property.name='innerHTML']",
          message: 'innerHTML ist verboten. Text nur als Text ausgeben.',
        },
        {
          selector: "MemberExpression[property.name='outerHTML']",
          message: 'outerHTML ist verboten.',
        },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'dangerouslySetInnerHTML ist verboten.',
        },
        {
          selector: "Property[key.name='marginLeft'], Property[key.name='marginRight'], Property[key.name='paddingLeft'], Property[key.name='paddingRight']",
          message: 'Use logical inline properties instead of physical left/right styles.',
        },
        {
          selector: "JSXAttribute[name.name='style'] Property[key.name='left'], JSXAttribute[name.name='style'] Property[key.name='right']",
          message: 'Use logical inline properties instead of physical left/right styles.',
        },
        {
          selector: "Property[key.name='textAlign'][value.value='left'], Property[key.name='textAlign'][value.value='right']",
          message: "Use textAlign: 'start' or 'end' instead of left or right.",
        },
      ],
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { module: 'readonly', require: 'readonly', exports: 'writable' },
    },
  },
)
