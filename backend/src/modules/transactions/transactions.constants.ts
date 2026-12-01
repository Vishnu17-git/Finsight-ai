export const DEFAULT_CATEGORIES = [
  { name: 'Salary', type: 'INCOME', color: '#16835d', icon: 'briefcase' },
  { name: 'Investment income', type: 'INCOME', color: '#16835d', icon: 'chart' },
  { name: 'Other income', type: 'INCOME', color: '#16835d', icon: 'plus' },
  { name: 'Housing', type: 'EXPENSE', color: '#bc6c25', icon: 'home' },
  { name: 'Food', type: 'EXPENSE', color: '#bc6c25', icon: 'utensils' },
  { name: 'Transport', type: 'EXPENSE', color: '#bc6c25', icon: 'car' },
  { name: 'Utilities', type: 'EXPENSE', color: '#bc6c25', icon: 'bolt' },
  { name: 'Healthcare', type: 'EXPENSE', color: '#bc6c25', icon: 'health' },
  { name: 'Other expense', type: 'EXPENSE', color: '#bc6c25', icon: 'minus' },
] as const

export const SORT_COLUMNS = {
  transactionDate: 't.transaction_date',
  amount: 't.amount',
  merchant: 't.merchant',
  createdAt: 't.created_at',
} as const

const supportedCurrencies = new Set(Intl.supportedValuesOf('currency'))
export const isSupportedCurrency = (value: string) => supportedCurrencies.has(value)
