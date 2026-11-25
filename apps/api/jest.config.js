/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/generated/**',
    '!src/server.ts',
  ],
  coverageDirectory: 'coverage',
  verbose: true,
  testTimeout: 10000,
  // Mock Prisma client
  moduleNameMapper: {
    '^@prisma/client$': '<rootDir>/tests/mocks/prisma.ts',
    '^../lib/prisma.js$': '<rootDir>/tests/mocks/prisma.ts',
    '^../lib/prisma.ts$': '<rootDir>/tests/mocks/prisma.ts',
    // Map .js imports in source to .ts files
    '^../features/notifications/notification.service.js$': '<rootDir>/src/features/notifications/notification.service.ts',
    '^../services/p2p-recipient.service.js$': '<rootDir>/src/services/p2p-recipient.service.ts',
    '^../lib/cache.js$': '<rootDir>/src/lib/cache.ts',
    '^../services/emergency-unlock.service.js$': '<rootDir>/src/services/emergency-unlock.service.ts',
    '^../services/bank-recipient.service.js$': '<rootDir>/src/services/bank-recipient.service.ts',
    '^../helper/fee-calculator.js$': '<rootDir>/src/helper/fee-calculator.ts',
    '^../constants/transfer-reasons.js$': '<rootDir>/src/constants/transfer-reasons.ts',
    '^../lib/sentry.js$': '<rootDir>/src/lib/sentry.ts',
    '^../helper/wallet-helpers.js$': '<rootDir>/src/helper/wallet-helpers.ts',
    '^../lib/baas.js$': '<rootDir>/src/lib/baas.ts',
    '^../utils/verification.js$': '<rootDir>/src/utils/verification.ts',
    '^../utils/tier-limits.js$': '<rootDir>/src/utils/tier-limits.ts',
    // Map same-directory imports in wallet.service.ts
    '^./p2p-recipient.service.js$': '<rootDir>/src/services/p2p-recipient.service.ts',
    '^./emergency-unlock.service.js$': '<rootDir>/src/services/emergency-unlock.service.ts',
    '^./bank-recipient.service.js$': '<rootDir>/src/services/bank-recipient.service.ts',
    // Map relative imports from tests
    '^../src/utils/(.*)$': '<rootDir>/src/utils/$1',
    '^../src/services/(.*)$': '<rootDir>/src/services/$1',
    '^../src/lib/(.*)$': '<rootDir>/src/lib/$1',
    '^../src/features/(.*)$': '<rootDir>/src/features/$1',
    '^../src/helper/(.*)$': '<rootDir>/src/helper/$1',
    '^../src/constants/(.*)$': '<rootDir>/src/constants/$1',
    '^../src/schemas/(.*)$': '<rootDir>/src/schemas/$1',
    '^../src/controller/(.*)$': '<rootDir>/src/controller/$1',
  },
};