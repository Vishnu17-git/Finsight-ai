import assert from 'node:assert/strict'
import test from 'node:test'
import { createTransactionSchema, transactionListQuerySchema, transferSchema } from './transactions.schemas.ts'

const accountA = '11111111-1111-4111-8111-111111111111'
const accountB = '22222222-2222-4222-8222-222222222222'
const date = '2026-12-01T12:00:00.000Z'

test('transaction amounts preserve decimal strings and reject zero, negative, exponent, and excess precision', () => {
  const base = { accountId: accountA, amount: '900719925474099.1234', currency: 'INR', transactionType: 'EXPENSE', transactionDate: date }
  assert.equal(createTransactionSchema.safeParse(base).success, true)
  assert.equal(createTransactionSchema.safeParse({ ...base, currency: 'ZZZ' }).success, false)
  for (const invalidAmount of ['0', '0.0000', '-1', '1e3', '1.12345']) {
    assert.equal(createTransactionSchema.safeParse({ ...base, amount: invalidAmount }).success, false, invalidAmount)
  }
})

test('transfer schema requires distinct accounts and valid positive amounts', () => {
  const base = { sourceAccountId: accountA, destinationAccountId: accountB, amount: '120.0450', transactionDate: date }
  assert.equal(transferSchema.safeParse(base).success, true)
  assert.equal(transferSchema.safeParse({ ...base, destinationAccountId: accountA }).success, false)
  assert.equal(transferSchema.safeParse({ ...base, amount: '0' }).success, false)
})

test('transaction filters compare decimal bounds without floating-point conversion and allow only sort fields', () => {
  const base = { organizationId: accountA }
  assert.equal(transactionListQuerySchema.safeParse({ ...base, minAmount: '900719925474099.1234', maxAmount: '900719925474099.1235' }).success, true)
  assert.equal(transactionListQuerySchema.safeParse({ ...base, minAmount: '900719925474099.1235', maxAmount: '900719925474099.1234' }).success, false)
  assert.equal(transactionListQuerySchema.safeParse({ ...base, sortBy: 'organizationId' }).success, false)
})
