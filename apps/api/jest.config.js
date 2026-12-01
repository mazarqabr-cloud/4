/**
 * Jest unit-test configuration for the API workspace.
 *
 * Root cause this fixes: `npm test` ran plain `jest` with no config, so the
 * default config had no transform for TypeScript and Jest tried to parse
 * *.spec.ts as plain JavaScript -> "Missing semicolon" SyntaxError.
 *
 * ts-jest compiles TS via apps/api/tsconfig.json (decorators + metadata).
 * @type {import('jest').Config}
 */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  moduleFileExtensions: ["js", "json", "ts"],
  moduleNameMapper: {
    "^@app/(.*)$": "<rootDir>/$1",
  },
  collectCoverageFrom: ["**/*.(t|j)s"],
  coverageDirectory: "../coverage",
  transform: {
    "^.+\\.ts$": ["ts-jest", { tsconfig: "<rootDir>/../tsconfig.json" }],
  },
};
