import { z } from 'zod'
import { isSupportedCurrency } from './transactions.constants.js'

const uuid = z.string().uuid()
const amount = z.string().regex(/^(?=.{1,21}$)\d{1,16}(\.\d{1,4})?$/, 'Amount must be a positive decimal with up to four fractional digits.').refine((value) => /[1-9]/.test(value), 'Amount must be greater than zero.')
const amountBound = z.string().regex(/^(?=.{1,21}$)\d{1,16}(\.\d{1,4})?$/, 'Amount bounds must be non-negative decimals with up to four fractional digits.')
const scaledAmount = (value: string) => { const [whole, fraction = ''] = value.split('.'); return BigInt(whole ?? '0') * 10000n + BigInt(fraction.padEnd(4, '0')) }
const currency = z.string().regex(/^[A-Z]{3}$/, 'Currency must be a three-letter ISO 4217 code.').refine(isSupportedCurrency, 'Currency must be a supported ISO 4217 code.')
const date = z.iso.datetime({ offset: true })
const type = z.enum(['INCOME', 'EXPENSE', 'TRANSFER'])
const status = z.enum(['PENDING', 'COMPLETED', 'CANCELLED'])
const safeText = (maximum: number) => z.string().trim().max(maximum).refine((value) => !value.includes('\0'), 'Text cannot contain null characters.')

export const organizationQuerySchema = z.object({ organizationId: uuid })
export const transactionParamsSchema = z.object({ id: uuid })
export const categoryParamsSchema = z.object({ id: uuid })
export const batchParamsSchema = z.object({ batchId: uuid })
const transactionListQueryShape = organizationQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(160).optional(), accountId: uuid.optional(), categoryId: uuid.optional(), tagId: uuid.optional(),
  transactionType: type.optional(), status: status.optional(), startDate: date.optional(), endDate: date.optional(),
  minAmount: amountBound.optional(), maxAmount: amountBound.optional(),
  sortBy: z.enum(['transactionDate', 'amount', 'merchant', 'createdAt']).default('transactionDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
const validateFilterRanges = <T extends { startDate?: string | undefined; endDate?: string | undefined; minAmount?: string | undefined; maxAmount?: string | undefined }>(query: T, context: z.RefinementCtx) => {
  if (query.startDate && query.endDate && Date.parse(query.startDate) > Date.parse(query.endDate)) context.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must not be before start date.' })
  if (query.minAmount && query.maxAmount && scaledAmount(query.minAmount) > scaledAmount(query.maxAmount)) context.addIssue({ code: 'custom', path: ['maxAmount'], message: 'Maximum amount must be at least the minimum amount.' })
}
export const transactionListQuerySchema = transactionListQueryShape.superRefine(validateFilterRanges)

export const createTransactionSchema = z.object({
  accountId: uuid, categoryId: uuid.nullable().optional(), amount, currency,
  transactionType: z.enum(['INCOME', 'EXPENSE']), merchant: safeText(160).nullable().optional(),
  description: safeText(1000).nullable().optional(), transactionDate: date,
  status: z.enum(['PENDING', 'COMPLETED']).default('COMPLETED'), referenceNumber: safeText(120).nullable().optional(),
  tagIds: z.array(uuid).max(20).default([]),
})
export const updateTransactionSchema = createTransactionSchema.partial().extend({ status: status.optional() })
  .refine((body) => Object.keys(body).length > 0, 'At least one field must be provided.')
export const transferSchema = z.object({ sourceAccountId: uuid, destinationAccountId: uuid, amount, transactionDate: date, description: z.string().trim().max(1000).nullable().optional(), referenceNumber: z.string().trim().max(120).nullable().optional() })
  .refine((body) => body.sourceAccountId !== body.destinationAccountId, { path: ['destinationAccountId'], message: 'Source and destination accounts must be different.' })
export const categoryListQuerySchema = organizationQuerySchema.extend({ type: z.enum(['INCOME', 'EXPENSE']).optional(), includeInactive: z.enum(['true', 'false']).default('false') })
export const createCategorySchema = z.object({ name: z.string().trim().min(1).max(80), type: z.enum(['INCOME', 'EXPENSE']), description: z.string().trim().max(500).nullable().optional(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(), icon: z.string().trim().max(50).nullable().optional() })
export const updateCategorySchema = createCategorySchema.partial().refine((body) => Object.keys(body).length > 0, 'At least one field must be provided.')
export const tagListQuerySchema = organizationQuerySchema
export const createTagSchema = z.object({ name: z.string().trim().min(1).max(50) })
export const importQuerySchema = organizationQuerySchema.extend({ accountId: uuid, fileName: z.string().trim().min(1).max(255) })
export const batchQuerySchema = organizationQuerySchema
export const exportQuerySchema = transactionListQueryShape.omit({ page: true, pageSize: true }).superRefine(validateFilterRanges)

export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>
