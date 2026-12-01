import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { listOrganizations, type Organization } from '../../organizations/api/organizations.api'
import { useAuth } from '../../auth/context/useAuth'
import { CategoryManager } from '../components/CategoryManager'
import { TransactionForm } from '../components/TransactionForm'
import { TransferForm } from '../components/TransferForm'
import { cancelTransaction, createCategory, createTag, createTransaction, createTransfer, deactivateCategory, downloadCsv, getTransaction, importCsv, listAccountOptions, listCategories, listTags, listTransactions, updateCategory, updateTransaction, type TransactionFilters } from '../api/transactions.api'
import type { AccountOption, Category, ImportBatch, Tag, Transaction, TransactionInput, TransferInput } from '../types/transactions.types'

function dateStart(value: string) { return value ? `${value}T00:00:00.000Z` : undefined }
function dateEnd(value: string) { return value ? `${value}T23:59:59.999Z` : undefined }
function amount(value: string, currency: string, type: string, direction?: string | null) {
  const sign = type === 'INCOME' ? '+' : type === 'EXPENSE' ? '−' : direction === 'OUTGOING' ? '−' : '+'
  const [whole = '0', rawFraction = ''] = value.split('.')
  const fraction = rawFraction.replace(/0+$/, '')
  try {
    const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).formatToParts(BigInt(whole))
    let lastNumberPart = -1
    for (let index = 0; index < parts.length; index += 1) if (parts[index]?.type === 'integer' || parts[index]?.type === 'group') lastNumberPart = index
    const decimal = fraction ? new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).formatToParts(1.1).find((part) => part.type === 'decimal')?.value ?? '.' : ''
    const formatted = parts.map((part, index) => `${part.value}${index === lastNumberPart && fraction ? `${decimal}${fraction}` : ''}`).join('')
    return `${sign}${formatted}`
  } catch { return `${sign}${currency} ${value}` }
}
function typeName(value: string, direction?: string | null) {
  if (value === 'TRANSFER') return direction === 'OUTGOING' ? 'Transfer out' : 'Transfer in'
  return value.toLowerCase()[0]?.toUpperCase() + value.toLowerCase().slice(1)
}

export function TransactionsPage() {
  const { accessToken } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [organizationId, setOrganizationId] = useState('')
  const [accounts, setAccounts] = useState<AccountOption[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<Array<{ currency: string; income: string; expense: string }>>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [tagId, setTagId] = useState('')
  const [transactionType, setTransactionType] = useState('')
  const [status, setStatus] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'transfer' | null>(null)
  const [selected, setSelected] = useState<Transaction>()
  const [detail, setDetail] = useState<Transaction>()
  const [importAccountId, setImportAccountId] = useState('')
  const [importBatch, setImportBatch] = useState<ImportBatch>()
  const organization = organizations.find((item) => item.id === organizationId)
  const canWrite = organization?.role === 'owner' || organization?.role === 'admin'
  const pageSize = 20

  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(1); setSearch(searchInput.trim()) }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (!accessToken) return
    let active = true
    void listOrganizations(accessToken).then((rows) => {
      if (!active) return
      setOrganizations(rows)
      setOrganizationId((current) => rows.some((row) => row.id === current) ? current : rows[0]?.id ?? '')
      if (!rows.length) setLoading(false)
    }).catch((cause) => { if (active) { setError(cause instanceof Error ? cause.message : 'Unable to load organizations.'); setLoading(false) } })
    return () => { active = false }
  }, [accessToken])

  useEffect(() => {
    if (!accessToken || !organizationId) return
    let active = true
    void Promise.all([listAccountOptions(accessToken, organizationId), listCategories(accessToken, organizationId, true), listTags(accessToken, organizationId)])
      .then(([accountRows, categoryRows, tagRows]) => { if (active) { setAccounts(accountRows); setCategories(categoryRows); setTags(tagRows); setImportAccountId((current) => accountRows.some((row) => row.id === current) ? current : accountRows[0]?.id ?? '') } })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load transaction options.') })
    return () => { active = false }
  }, [accessToken, organizationId])

  const filters: TransactionFilters = useMemo(() => ({
    page, pageSize, search: search || undefined, accountId: accountId || undefined, categoryId: categoryId || undefined, tagId: tagId || undefined,
    transactionType: transactionType || undefined, status: status || undefined, startDate: dateStart(startDate), endDate: dateEnd(endDate),
    minAmount: minAmount || undefined, maxAmount: maxAmount || undefined, sortBy: 'transactionDate', sortOrder,
  }), [page, pageSize, search, accountId, categoryId, tagId, transactionType, status, startDate, endDate, minAmount, maxAmount, sortOrder])
  const load = useCallback(async () => {
    if (!accessToken || !organizationId) return
    setLoading(true)
    try {
      const result = await listTransactions(accessToken, organizationId, filters)
      setTransactions(result.items); setSummary(result.summary ?? []); setTotal(result.pagination.total); setError('')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load transactions.') }
    finally { setLoading(false) }
  }, [accessToken, organizationId, filters])
  useEffect(() => { void Promise.resolve().then(load) }, [load])

  function changeFilter(update: () => void) { setPage(1); setLoading(true); setError(''); update() }
  async function refreshOptions() {
    if (!accessToken || !organizationId) return
    const [categoryRows, tagRows] = await Promise.all([listCategories(accessToken, organizationId, true), listTags(accessToken, organizationId)])
    setCategories(categoryRows); setTags(tagRows)
  }
  async function runMutation(action: () => Promise<unknown>, message: string) {
    setBusy(true); setError(''); setNotice('')
    try { await action(); setNotice(message); setFormMode(null); setSelected(undefined); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Request could not be completed.') }
    finally { setBusy(false) }
  }
  function saveTransaction(input: TransactionInput) {
    if (!accessToken || !organizationId) return
    void runMutation(() => selected
      ? updateTransaction(accessToken, organizationId, selected.id, input)
      : createTransaction(accessToken, organizationId, input), selected ? 'Transaction updated.' : 'Transaction added.')
  }
  function saveTransfer(input: TransferInput) {
    if (!accessToken || !organizationId) return
    void runMutation(() => createTransfer(accessToken, organizationId, input), 'Transfer created.')
  }
  async function openDetails(transaction: Transaction) {
    if (!accessToken || !organizationId) return
    setBusy(true); setError('')
    try { setDetail(await getTransaction(accessToken, organizationId, transaction.id)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load transaction details.') }
    finally { setBusy(false) }
  }
  async function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!accessToken || !organizationId) return
    const file = (event.currentTarget.elements.namedItem('transaction-csv') as HTMLInputElement | null)?.files?.[0]
    if (!file) { setError('Select a CSV file to import.'); return }
    if (!importAccountId) { setError('Select an account for the imported transactions.'); return }
    setBusy(true); setError(''); setImportBatch(undefined); setNotice('')
    try { const batch = await importCsv(accessToken, organizationId, importAccountId, file); setImportBatch(batch); setNotice(`${batch.successful_rows} rows imported; ${batch.failed_rows} failed and ${batch.duplicate_rows} duplicates skipped.`); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'CSV import failed.') }
    finally { setBusy(false) }
  }
  async function handleExport() {
    if (!accessToken || !organizationId) return
    setBusy(true); setError('')
    try { await downloadCsv(accessToken, organizationId, filters); setNotice('CSV export downloaded.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'CSV export failed.') }
    finally { setBusy(false) }
  }
  async function manageCategory(action: () => Promise<unknown>, message: string) {
    if (!accessToken || !organizationId) return
    await runMutation(async () => { await action(); await refreshOptions() }, message)
  }

  return <section className="transactions-page">
    <header className="page-heading transaction-heading"><div><span className="eyebrow">FINANCIAL ACTIVITY</span><h1>Transactions</h1><p>Review and manage organization account activity.</p></div><div className="transaction-header-actions">{organizations.length > 0 && <label className="org-field">Organization<select value={organizationId} onChange={(event) => { setOrganizationId(event.target.value); setPage(1); setLoading(true); setImportBatch(undefined) }}>{organizations.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}{canWrite && <><button className="secondary-button" onClick={() => setFormMode('transfer')} disabled={accounts.length < 2}>Transfer</button><button className="primary-button" onClick={() => { setSelected(undefined); setFormMode('create') }} disabled={!accounts.length}>Add transaction</button></>}</div></header>
    {error && <p className="org-message org-error" role="alert">{error}</p>}{notice && <p className="org-message org-success" role="status">{notice}</p>}
    {!loading && organizations.length === 0 && <div className="org-panel transaction-empty"><h2>Create an organization first</h2><p>Transactions are stored within an organization.</p><a className="secondary-button" href="/organizations">Go to organizations</a></div>}
    {organizationId && <>
      <div className="transaction-summary-grid"><article className="transaction-summary-card"><span>Transactions</span><strong>{total}</strong><small>Matching current filters</small></article>{summary.length ? summary.map((item) => <article className="transaction-summary-card" key={item.currency}><span>Income · {item.currency}</span><strong className="transaction-income">{amount(item.income, item.currency, 'INCOME')}</strong><small>Filtered completed and pending activity</small><span>Expenses · {item.currency}</span><strong className="transaction-expense">{amount(item.expense, item.currency, 'EXPENSE')}</strong></article>) : <article className="transaction-summary-card"><span>Income and expenses</span><strong>—</strong><small>No matching transaction activity</small></article>}</div>
      <section className="org-panel transaction-controls"><div className="transaction-filter-grid">
        <label className="org-field transaction-filter-search">Search<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Merchant, description, reference, account" /></label>
        <label className="org-field">Account<select value={accountId} onChange={(event) => changeFilter(() => setAccountId(event.target.value))}><option value="">All accounts</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="org-field">Category<select value={categoryId} onChange={(event) => changeFilter(() => setCategoryId(event.target.value))}><option value="">All categories</option>{categories.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="org-field">Tag<select value={tagId} onChange={(event) => changeFilter(() => setTagId(event.target.value))}><option value="">All tags</option>{tags.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="org-field">Type<select value={transactionType} onChange={(event) => changeFilter(() => setTransactionType(event.target.value))}><option value="">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expense</option><option value="TRANSFER">Transfer</option></select></label>
        <label className="org-field">Status<select value={status} onChange={(event) => changeFilter(() => setStatus(event.target.value))}><option value="">All statuses</option><option value="PENDING">Pending</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></label>
        <label className="org-field">From<input type="date" value={startDate} onChange={(event) => changeFilter(() => setStartDate(event.target.value))} /></label>
        <label className="org-field">To<input type="date" value={endDate} onChange={(event) => changeFilter(() => setEndDate(event.target.value))} /></label>
        <label className="org-field">Minimum<input inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,4})?" value={minAmount} onChange={(event) => changeFilter(() => setMinAmount(event.target.value))} /></label>
        <label className="org-field">Maximum<input inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,4})?" value={maxAmount} onChange={(event) => changeFilter(() => setMaxAmount(event.target.value))} /></label>
        <label className="org-field">Order<select value={sortOrder} onChange={(event) => changeFilter(() => setSortOrder(event.target.value as 'asc' | 'desc'))}><option value="desc">Newest first</option><option value="asc">Oldest first</option></select></label>
      </div><div className="transaction-toolbar-actions"><span>{total} records</span><div><button className="secondary-button" onClick={() => void handleExport()} disabled={busy}>Export CSV</button>{canWrite && <form className="transaction-import-form" onSubmit={(event) => void handleImport(event)}><label className="org-field">Import into<select value={importAccountId} onChange={(event) => setImportAccountId(event.target.value)} required>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="transaction-file-label">CSV file<input name="transaction-csv" type="file" accept=".csv,text/csv" required /></label><button className="secondary-button" disabled={busy || !accounts.length}>{busy ? 'Working…' : 'Import CSV'}</button></form>}</div></div>
      {importBatch && <section className="transaction-import-result" role="status"><strong>Import {importBatch.status.toLowerCase().replaceAll('_', ' ')}</strong><span>{importBatch.successful_rows} imported · {importBatch.failed_rows} failed · {importBatch.duplicate_rows} duplicates</span>{importBatch.row_errors.length > 0 && <details><summary>Review row messages ({importBatch.row_errors.length})</summary><ul>{importBatch.row_errors.map((row, index) => <li key={`${row.row}-${row.code}-${index}`}>Row {row.row}: {row.message}</li>)}</ul></details>}</section>}
      </section>
      {canWrite && <details className="org-panel transaction-category-manager"><summary>Manage categories and tags</summary><CategoryManager categories={categories} tags={tags} busy={busy}
        onCreateCategory={(input) => void manageCategory(() => createCategory(accessToken as string, organizationId, input), 'Category created.')}
        onUpdateCategory={(id, input) => void manageCategory(() => updateCategory(accessToken as string, organizationId, id, input), 'Category updated.')}
        onDeactivateCategory={(id) => void manageCategory(() => deactivateCategory(accessToken as string, organizationId, id), 'Category deactivated.')}
        onCreateTag={(name) => void manageCategory(() => createTag(accessToken as string, organizationId, name), 'Tag created.')}
      /></details>}
      <section className="org-panel transaction-table-panel">{loading ? <div className="transaction-loading" role="status" aria-busy="true">Loading transactions…</div> : transactions.length ? <div className="org-table-wrap transaction-table-wrap"><table className="org-table transaction-table"><thead><tr><th>Date</th><th>Merchant / description</th><th>Account</th><th>Category / tags</th><th>Type</th><th>Status</th><th className="transaction-amount-col">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.id}>
        <td>{new Date(transaction.transaction_date).toLocaleDateString()}</td><td><button className="transaction-link-button" onClick={() => void openDetails(transaction)}><strong>{transaction.merchant || typeName(transaction.transaction_type, transaction.transfer_direction)}</strong></button>{transaction.description && <small>{transaction.description}</small>}</td><td>{transaction.account_name}</td><td>{transaction.category_name || '—'}{transaction.tags?.length > 0 && <small>{transaction.tags.map((tag) => tag.name).join(', ')}</small>}</td><td>{typeName(transaction.transaction_type, transaction.transfer_direction)}</td><td><span className={`account-status status-${transaction.status.toLowerCase()}`}>{transaction.status.toLowerCase()}</span></td><td className={`transaction-amount ${transaction.transaction_type === 'INCOME' ? 'transaction-income' : transaction.transaction_type === 'EXPENSE' ? 'transaction-expense' : ''}`}>{amount(transaction.amount, transaction.currency, transaction.transaction_type, transaction.transfer_direction)}</td><td><div className="transaction-row-actions"><button className="text-button" onClick={() => void openDetails(transaction)}>Details</button>{canWrite && transaction.transaction_type !== 'TRANSFER' && transaction.status !== 'CANCELLED' && <button className="text-button" onClick={() => { setSelected(transaction); setFormMode('edit') }}>Edit</button>}{canWrite && transaction.status !== 'CANCELLED' && <button className="text-button" onClick={() => { if (window.confirm('Cancel this transaction? Its revision history will be retained.')) void runMutation(() => cancelTransaction(accessToken as string, organizationId, transaction.id), 'Transaction cancelled.') }}>Cancel</button>}</div></td>
      </tr>)}</tbody></table></div> : <div className="transaction-empty"><h2>{total ? 'No transactions on this page' : 'No transactions found'}</h2><p>{total ? 'Use pagination to see more records.' : 'Create a transaction or change your filters to get started.'}</p>{canWrite && !total && <button className="primary-button" onClick={() => setFormMode('create')} disabled={!accounts.length}>Add transaction</button>}</div>}
      {total > pageSize && <nav className="account-pagination" aria-label="Transaction pages"><button className="secondary-button" onClick={() => { setPage((current) => Math.max(1, current - 1)); setLoading(true) }} disabled={page === 1}>Previous</button><span>Page {page} of {Math.ceil(total / pageSize)}</span><button className="secondary-button" onClick={() => { setPage((current) => current + 1); setLoading(true) }} disabled={page >= Math.ceil(total / pageSize)}>Next</button></nav>}
      </section>
    </>}
    {formMode && <div className="account-modal-backdrop"><section className="account-modal transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-form-title"><div className="transaction-modal-heading"><h2 id="transaction-form-title">{formMode === 'transfer' ? 'Transfer between accounts' : formMode === 'edit' ? 'Edit transaction' : 'Add transaction'}</h2><button type="button" className="text-button" onClick={() => setFormMode(null)} aria-label="Close dialog">Close</button></div>{formMode === 'transfer' ? <TransferForm accounts={accounts} busy={busy} onSubmit={saveTransfer} onCancel={() => setFormMode(null)} /> : <TransactionForm accounts={accounts} categories={categories} tags={tags} initial={formMode === 'edit' ? selected : undefined} busy={busy} onSubmit={saveTransaction} onCancel={() => setFormMode(null)} />}</section></div>}
    {detail && <div className="account-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(undefined) }}><section className="account-modal transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title"><div className="transaction-modal-heading"><h2 id="transaction-detail-title">Transaction details</h2><button type="button" className="text-button" onClick={() => setDetail(undefined)}>Close</button></div><dl className="transaction-detail-list"><div><dt>Merchant</dt><dd>{detail.merchant || '—'}</dd></div><div><dt>Amount</dt><dd>{amount(detail.amount, detail.currency, detail.transaction_type, detail.transfer_direction)}</dd></div><div><dt>Type and status</dt><dd>{typeName(detail.transaction_type, detail.transfer_direction)} · {detail.status.toLowerCase()}</dd></div><div><dt>Account</dt><dd>{detail.account_name}</dd></div><div><dt>Category</dt><dd>{detail.category_name || 'Uncategorized'}</dd></div><div><dt>Date</dt><dd>{new Date(detail.transaction_date).toLocaleString()}</dd></div><div><dt>Description</dt><dd>{detail.description || '—'}</dd></div><div><dt>Reference</dt><dd>{detail.reference_number || '—'}</dd></div><div><dt>Tags</dt><dd>{detail.tags?.map((tag) => tag.name).join(', ') || '—'}</dd></div><div><dt>Source</dt><dd>{detail.source}</dd></div></dl></section></div>}
  </section>
}
