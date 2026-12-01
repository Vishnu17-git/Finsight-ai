export type AccountRole = 'owner' | 'admin' | 'member'
export type AccountType = 'CHECKING' | 'SAVINGS' | 'CASH' | 'CREDIT_CARD' | 'INVESTMENT' | 'LOAN' | 'OTHER'
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED'

export type AccountInput = {
  name: string
  accountType: AccountType
  institutionName?: string | null
  accountNumberMasked?: string | null
  currency?: string
}

export type BalanceInput = {
  balance: string
  availableBalance?: string | null
  recordedAt?: string
  source?: string
}
