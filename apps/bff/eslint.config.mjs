import base from '@platzifc/config/eslint/base';

export default [
  ...base,
  {
    languageOptions: { parserOptions: { emitDecoratorMetadata: true, experimentalDecorators: true } },
  },
  { ignores: ['dist/**', 'src/generated/**', 'coverage/**'] },
];
