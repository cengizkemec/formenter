export default {
  sourceDir: '.',
  artifactsDir: 'web-ext-artifacts',
  ignoreFiles: [
    'node_modules/**',
    '.git/**',
    '.github/**',
    'tests/**',
    'scripts/**',
    'docs/**',
    'web-ext-artifacts/**',
    'README.md',
    'README.tr.md',
    'PRIVACY.md',
    'CHANGELOG.md',
    'CONTRIBUTING.md',
    'SECURITY.md',
    'LICENSE',
    'store/**',
    'package.json',
    'package-lock.json',
    'web-ext-config.mjs',
    '.gitignore'
  ],
  build: {
    overwriteDest: true
  }
};
