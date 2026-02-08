/**
 * Commitlint Configuration
 * Enforces conventional commit messages
 *
 * Valid formats:
 *   feat: add new feature
 *   fix: resolve bug
 *   chore: update dependencies
 *   docs: update readme
 *   style: format code
 *   refactor: restructure code
 *   test: add tests
 *   perf: improve performance
 *   ci: update CI config
 */

module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',     // New feature
        'fix',      // Bug fix
        'chore',    // Maintenance
        'docs',     // Documentation
        'style',    // Formatting
        'refactor', // Code restructure
        'test',     // Tests
        'perf',     // Performance
        'ci',       // CI/CD
        'revert',   // Revert commit
      ],
    ],
    'subject-case': [2, 'always', 'lower-case'],
    'subject-empty': [2, 'never'],
    'type-empty': [2, 'never'],
    'subject-max-length': [2, 'always', 100],
  },
};
