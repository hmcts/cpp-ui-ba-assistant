// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'build/**', '.angular/**'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { prefix: '', style: 'kebab-case', type: 'element' }
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { prefix: '', style: 'camelCase', type: 'attribute' }
      ],
      '@angular-eslint/component-class-suffix': ['error', { suffixes: [''] }],
      '@angular-eslint/no-output-on-prefix': 'off'
    }
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {}
  }
);
