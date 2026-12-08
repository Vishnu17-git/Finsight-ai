import { z } from 'zod'

const currency = z.string().regex(/^[A-Z]{3}$/, 'Currency must be a three-letter ISO 4217 code.')
const amount = z.string().regex(/^-?\d{1,16}(\.\d{1,4})?$/, 'Amount must be a decimal with up to four fractional digits.')
export const organizationQuerySchema = z.object({ organizationId: z.string().uuid() })
export const accountParamsSchema = z.object({ id: z.string().uuid() })
export const createAccountSchema = z.object({
  name: z.string().trim().min(1).max(120),
  accountType: z.enum(['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD', 'INVESTMENT', 'LOAN', 'OTHER']),
  institutionName: z.string().trim().max(120).nullable().optional(),
  accountNumberMasked: z.string().trim().max(32).regex(/^[0-9*•xX -]+$/, 'Account number may contain only digits, spaces, hyphens, or mask characters.').nullable().optional(),
  currency: currency.default('INR'),
})
export const updateAccountSchema = createAccountSchema.partial().refine((value) => Object.keys(value).length > 0, 'At least one field must be provided.')
export const accountListQuerySchema = organizationQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'CLOSED']).optional(),
  accountType: z.enum(['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD', 'INVESTMENT', 'LOAN', 'OTHER']).optional(),
})
export const historyQuerySchema = organizationQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
export const createBalanceSchema = z.object({
  balance: amount,
  availableBalance: amount.nullable().optional(),
  recordedAt: z.iso.datetime({ offset: true }).optional(),
  source: z.string().trim().min(1).max(40).default('manual'),
})
