export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED'
export type CategoryType = 'INCOME' | 'EXPENSE'
export type AccountRow = { id: string; currency: string; status: string }
export type TransactionInput = {
  accountId: string
  categoryId?: string | null
  amount: string
  currency: string
  transactionType: 'INCOME' | 'EXPENSE'
  merchant?: string | null
  description?: string | null
  transactionDate: string
  status?: 'PENDING' | 'COMPLETED'
  referenceNumber?: string | null
  tagIds?: string[]
}
export type TransactionUpdateInput = Partial<Omit<TransactionInput, 'status'>> & { status?: TransactionStatus }
export type TransactionFilters = {
  page: number
  pageSize: number
  search?: string | undefined
  accountId?: string | undefined
  categoryId?: string | undefined
  tagId?: string | undefined
  transactionType?: TransactionType | undefined
  status?: TransactionStatus | undefined
  startDate?: string | undefined
  endDate?: string | undefined
  minAmount?: string | undefined
  maxAmount?: string | undefined
  sortBy: 'transactionDate' | 'amount' | 'merchant' | 'createdAt'
  sortOrder: 'asc' | 'desc'
}
export type CategoryInput = { name: string; type: CategoryType; description?: string | null; color?: string | null; icon?: string | null }
export type TransferInput = { sourceAccountId: string; destinationAccountId: string; amount: string; transactionDate: string; description?: string | null; referenceNumber?: string | null }
