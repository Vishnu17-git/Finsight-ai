import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listOrganizations, type Organization } from '../../organizations/api/organizations.api'
import { useAuth } from '../../auth/context/useAuth'
import { createAccount, listAccounts } from '../api/accounts.api'
import { AccountForm } from '../components/AccountForm'
import type { Account, AccountInput } from '../types/accounts.types'

function money(value: string | null | undefined, currency: string) {
  if (value == null) return 'No balance recorded'
  return `${currency} ${value}`
}
function typeLabel(value: string) { return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) }
function maskAccountNumber(value: string | null | undefined) {
  if (!value) return ''
  const compact = value.replace(/\s+/g, '')
  if (compact.length <= 4) return `•••• ${compact}`
  return `•••• ${compact.slice(-4)}`
}

export function AccountsPage() {
  const { accessToken } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [organizationId, setOrganizationId] = useState('')
  const [accounts, setAccounts] = useState<Account[]>([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [accountType, setAccountType] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    if (!accessToken || !organizationId) return
    try { const result = await listAccounts(accessToken, organizationId, { search, status: status || undefined, accountType: accountType || undefined, page }); setAccounts(result.items); setTotal(result.pagination.total); setError('') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load accounts.') }
    finally { setLoading(false) }
  }, [accessToken, organizationId, search, status, accountType, page])
  useEffect(() => { if (!accessToken) return; void listOrganizations(accessToken).then((rows) => { setOrganizations(rows); setOrganizationId((selected) => rows.some((row) => row.id === selected) ? selected : rows[0]?.id ?? ''); if (!rows.length) setLoading(false) }).catch((cause) => { setError(cause instanceof Error ? cause.message : 'Unable to load organizations.'); setLoading(false) }) }, [accessToken])
  useEffect(() => { void Promise.resolve().then(load) }, [load])
  async function submit(input: AccountInput) {
    if (!accessToken || !organizationId) return
    setBusy(true); setError('')
    try { await createAccount(accessToken, organizationId, input); setShowForm(false); setNotice('Account created.'); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to create account.') }
    finally { setBusy(false) }
  }
  const activeOrganization = organizations.find((item) => item.id === organizationId)
  return <section className="accounts-page">
    <header className="page-heading account-heading"><div><span className="eyebrow">FINANCIAL DATA</span><h1>Accounts</h1><p>Manage accounts and review their latest recorded balances.</p></div><div className="account-heading-actions">{organizations.length > 0 && <label className="org-field">Organization<select value={organizationId} onChange={(event) => { setLoading(true); setPage(1); setOrganizationId(event.target.value) }}>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>}<button className="primary-button" onClick={() => { setShowForm(true); setNotice('') }} disabled={!activeOrganization}>Add account</button></div></header>
    {error && <p className="org-message org-error" role="alert">{error}</p>}{notice && <p className="org-message org-success" role="status">{notice}</p>}
    {!loading && organizations.length === 0 && <div className="org-panel account-state"><h2>Create an organization first</h2><p>Accounts belong to an organization. Set up or join one before adding financial accounts.</p><Link className="secondary-button" to="/organizations">Go to organizations</Link></div>}
    {showForm && <div className="account-modal-backdrop"><section className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-form-title"><h2 id="account-form-title">Add an account</h2><AccountForm busy={busy} onSubmit={(input) => void submit(input)} onCancel={() => setShowForm(false)} /></section></div>}
    {activeOrganization && <><div className="accounts-toolbar"><label className="org-field">Search accounts<input type="search" value={search} onChange={(event) => { setLoading(true); setPage(1); setSearch(event.target.value) }} placeholder="Name or institution" /></label><label className="org-field">Status<select value={status} onChange={(event) => { setLoading(true); setPage(1); setStatus(event.target.value) }}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="CLOSED">Closed</option></select></label><label className="org-field">Type<select value={accountType} onChange={(event) => { setLoading(true); setPage(1); setAccountType(event.target.value) }}><option value="">All types</option><option value="CHECKING">Checking</option><option value="SAVINGS">Savings</option><option value="CASH">Cash</option><option value="CREDIT_CARD">Credit card</option><option value="INVESTMENT">Investment</option><option value="LOAN">Loan</option><option value="OTHER">Other</option></select></label><span>{total} {total === 1 ? 'account' : 'accounts'}</span></div>
      {loading ? <div className="org-panel account-state" role="status" aria-busy="true">Loading accounts…</div> : accounts.length ? <><div className="account-grid">{accounts.map((account) => <article className="account-card" key={account.id}><div className="account-card-top"><span className="account-type-mark" aria-hidden="true">{account.account_type.slice(0, 1)}</span><span className={`account-status status-${account.status.toLowerCase()}`}>{typeLabel(account.status)}</span></div><h2><Link to={`/accounts/${account.id}?organizationId=${organizationId}`}>{account.name}</Link></h2><p>{typeLabel(account.account_type)}{account.institution_name ? ` · ${account.institution_name}` : ''}</p><strong className="account-balance">{money(account.current_balance, account.currency)}</strong><div className="account-card-bottom"><span>{account.currency}{account.account_number_masked ? ` · ${maskAccountNumber(account.account_number_masked)}` : ''}</span><Link to={`/accounts/${account.id}?organizationId=${organizationId}`}>View details <span aria-hidden="true">→</span></Link></div></article>)}</div>{total > 12 && <nav className="account-pagination" aria-label="Account pages"><button className="secondary-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button><span>Page {page} of {Math.ceil(total / 12)}</span><button className="secondary-button" onClick={() => setPage((current) => current + 1)} disabled={page >= Math.ceil(total / 12)}>Next</button></nav>}</> : <div className="org-panel account-state"><h2>{search || status || accountType ? 'No matching accounts' : 'No accounts yet'}</h2><p>{search || status || accountType ? 'Try changing your search or filters.' : 'Add an account to start keeping financial balance snapshots.'}</p>{!search && !status && !accountType && <button className="primary-button" onClick={() => setShowForm(true)}>Add your first account</button>}</div>}</>}
  </section>
}
