export type AccountType = 'CHECKING' | 'SAVINGS' | 'CASH' | 'CREDIT_CARD' | 'INVESTMENT' | 'LOAN' | 'OTHER'
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED'
export type Account = {
  id: string
  organization_id: string
  account_type: AccountType
  name: string
  institution_name: string | null
  account_number_masked: string | null
  currency: string
  status: AccountStatus
  created_at: string
  updated_at: string
  current_balance?: string | null
  current_available_balance?: string | null
  balance_recorded_at?: string | null
}
export type Balance = { id: string; account_id: string; balance: string; available_balance: string | null; recorded_at: string; source: string }
export type AccountInput = { name: string; accountType: AccountType; institutionName?: string | null; accountNumberMasked?: string | null; currency: string }
export type Page<T> = { items: T[]; pagination: { page: number; pageSize: number; total: number } }
