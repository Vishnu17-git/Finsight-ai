export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED'
export type CategoryType = 'INCOME' | 'EXPENSE'
export type AccountOption = { id: string; name: string; currency: string; status: string }
export type Category = { id: string; name: string; type: CategoryType; description: string | null; color: string | null; icon: string | null; is_default: boolean; is_active: boolean }
export type Tag = { id: string; name: string }
export type Transaction = {
  id: string; account_id: string; account_name: string; category_id: string | null; category_name: string | null
  import_batch_id: string | null; transfer_group_id: string | null; transfer_direction: 'OUTGOING' | 'INCOMING' | null
  amount: string; currency: string; transaction_type: TransactionType; merchant: string | null; description: string | null
  transaction_date: string; source: string; status: TransactionStatus; reference_number: string | null; tags: Tag[]
}
export type TransactionInput = { accountId: string; categoryId?: string | null; amount: string; currency: string; transactionType: 'INCOME' | 'EXPENSE'; merchant?: string | null; description?: string | null; transactionDate: string; status?: 'PENDING' | 'COMPLETED'; referenceNumber?: string | null; tagIds?: string[] }
export type TransferInput = { sourceAccountId: string; destinationAccountId: string; amount: string; transactionDate: string; description?: string | null; referenceNumber?: string | null }
export type Page<T> = { items: T[]; pagination: { page: number; pageSize: number; total: number }; summary?: Array<{ currency: string; income: string; expense: string }> }
export type ImportBatch = { id: string; file_name: string; total_rows: number; successful_rows: number; failed_rows: number; duplicate_rows: number; status: string; row_errors: Array<{ row: number; code: string; message: string }> }
