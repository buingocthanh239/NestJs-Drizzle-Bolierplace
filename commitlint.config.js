module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',     // new feature
        'fix',      // bug fix
        'update',   // update existing logic/behavior (not a bug)
        'refactor', // code refactoring
        'docs',     // documentation only
        'style',    // formatting, whitespace, no logic change
        'test',     // add or update tests
        'chore',    // build, config, dependencies
        'perf',     // performance improvement
        'ci',       // CI/CD changes
        'revert',   // revert a previous commit
        'wip',      // work in progress
      ],
    ],
    'subject-case': [2, 'never', ['sentence-case', 'start-case', 'pascal-case', 'upper-case']],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [1, 'always', 100],
  },
};
