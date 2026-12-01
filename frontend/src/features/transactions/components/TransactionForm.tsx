import { useState, type FormEvent } from 'react'
import type { AccountOption, Category, Tag, Transaction, TransactionInput } from '../types/transactions.types'

function isoDate(value?: string) { return value ? new Date(value).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10) }

export function TransactionForm({ accounts, categories, tags, initial, busy, onSubmit, onCancel }: {
  accounts: AccountOption[]; categories: Category[]; tags: Tag[]; initial?: Transaction; busy: boolean
  onSubmit: (input: TransactionInput) => void; onCancel: () => void
}) {
  const [transactionType, setTransactionType] = useState<'INCOME' | 'EXPENSE'>(initial?.transaction_type === 'INCOME' ? 'INCOME' : 'EXPENSE')
  const [accountId, setAccountId] = useState(initial?.account_id ?? accounts[0]?.id ?? '')
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [amount, setAmount] = useState(initial?.amount ?? '')
  const [merchant, setMerchant] = useState(initial?.merchant ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [transactionDate, setTransactionDate] = useState(isoDate(initial?.transaction_date))
  const [status, setStatus] = useState<'PENDING' | 'COMPLETED'>(initial?.status === 'PENDING' ? 'PENDING' : 'COMPLETED')
  const [referenceNumber, setReferenceNumber] = useState(initial?.reference_number ?? '')
  const [tagIds, setTagIds] = useState(initial?.tags.map((tag) => tag.id) ?? [])
  const account = accounts.find((item) => item.id === accountId)
  const validAmount = /^(?=.{1,21}$)\d{1,16}(\.\d{1,4})?$/.test(amount) && /[1-9]/.test(amount)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!account || !validAmount || !transactionDate) return
    onSubmit({ accountId, categoryId: categoryId || null, amount, currency: account.currency.trim(), transactionType, merchant: merchant.trim() || null, description: description.trim() || null, transactionDate: `${transactionDate}T12:00:00.000Z`, status, referenceNumber: referenceNumber.trim() || null, tagIds })
  }
  return <form className="transaction-form" onSubmit={submit}>
    <div className="transaction-form-grid">
      <label className="org-field">Type<select value={transactionType} onChange={(event) => { setTransactionType(event.target.value as 'INCOME' | 'EXPENSE'); setCategoryId('') }}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label>
      <label className="org-field">Account<select required value={accountId} onChange={(event) => setAccountId(event.target.value)}>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.currency}</option>)}</select></label>
      <label className="org-field">Amount ({account?.currency ?? 'currency'})<input required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,4})?" value={amount} onChange={(event) => setAmount(event.target.value)} aria-invalid={amount !== '' && !validAmount} /></label>
      <label className="org-field">Date<input required type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} /></label>
      <label className="org-field">Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">Uncategorized</option>{categories.filter((category) => category.is_active && category.type === transactionType).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="org-field">Status<select value={status} onChange={(event) => setStatus(event.target.value as 'PENDING' | 'COMPLETED')}><option value="COMPLETED">Completed</option><option value="PENDING">Pending</option></select></label>
      <label className="org-field transaction-field-wide">Merchant<input maxLength={160} value={merchant} onChange={(event) => setMerchant(event.target.value)} /></label>
      <label className="org-field transaction-field-wide">Description<input maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <label className="org-field">Reference number<input maxLength={120} value={referenceNumber} onChange={(event) => setReferenceNumber(event.target.value)} /></label>
      <label className="org-field">Tags<select multiple value={tagIds} onChange={(event) => setTagIds(Array.from(event.target.selectedOptions, (option) => option.value))}>{tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select></label>
    </div>
    {!validAmount && amount && <p className="transaction-form-error" role="alert">Enter a positive amount with up to four decimal places.</p>}
    <div className="account-form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button className="primary-button" disabled={busy || !accounts.length}>{busy ? 'Saving…' : initial ? 'Save transaction' : 'Add transaction'}</button></div>
  </form>
}
