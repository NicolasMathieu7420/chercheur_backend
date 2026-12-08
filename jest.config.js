/** @type {import('jest').Config} */
module.exports = {
  // API Express : pas de navigateur, on teste dans Node
  testEnvironment: 'node',
  testPathIgnorePatterns: ['/node_modules/'],
};
