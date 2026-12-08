import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { listOrganizations, type Organization } from '../../organizations/api/organizations.api'
import { useAuth } from '../../auth/context/useAuth'
import { deactivateAccount, getAccount, getBalanceHistory, recordBalance, updateAccount } from '../api/accounts.api'
import { AccountForm } from '../components/AccountForm'
import type { Account, AccountInput, Balance } from '../types/accounts.types'

const money = (value: string, currency: string) => `${currency} ${value}`
function maskAccountNumber(value: string | null | undefined) {
  if (!value) return ''
  const compact = value.replace(/\s+/g, '')
  return compact.length <= 4 ? `•••• ${compact}` : `•••• ${compact.slice(-4)}`
}

export function AccountDetailsPage() {
  const { accessToken } = useAuth()
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [organizationId, setOrganizationId] = useState(params.get('organizationId') ?? '')
  const [account, setAccount] = useState<Account>()
  const [history, setHistory] = useState<Balance[]>([])
  const [balance, setBalance] = useState('')
  const [availableBalance, setAvailableBalance] = useState('')
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    if (!accessToken || !organizationId || !id) return
    try { const [found, snapshots] = await Promise.all([getAccount(accessToken, organizationId, id), getBalanceHistory(accessToken, organizationId, id)]); setAccount(found); setHistory(snapshots.items); setError('') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load account.') }
    finally { setLoading(false) }
  }, [accessToken, organizationId, id])
  useEffect(() => { if (!accessToken) return; void listOrganizations(accessToken).then((rows) => { setOrganizations(rows); const selected = rows.some((row) => row.id === organizationId) ? organizationId : rows[0]?.id ?? ''; setOrganizationId(selected); setParams((old) => { old.set('organizationId', selected); return old }, { replace: true }); if (!selected) setLoading(false) }).catch((cause) => { setError(cause instanceof Error ? cause.message : 'Unable to load organizations.'); setLoading(false) }) }, [accessToken, organizationId, setParams])
  useEffect(() => { void Promise.resolve().then(load) }, [load])
  async function save(input: AccountInput) {
    if (!accessToken) return
    setBusy(true); setError('')
    try { setAccount(await updateAccount(accessToken, organizationId, id, input)); setEditing(false); setNotice('Account updated.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update account.') }
    finally { setBusy(false) }
  }
  async function addBalance(event: FormEvent) {
    event.preventDefault()
    if (!accessToken) return
    setBusy(true); setError('')
    try { await recordBalance(accessToken, organizationId, id, balance, availableBalance || undefined); setBalance(''); setAvailableBalance(''); setNotice('Balance snapshot recorded.'); setLoading(true); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to record balance.') }
    finally { setBusy(false) }
  }
  async function deactivate() {
    if (!accessToken || !window.confirm('Deactivate this account? Its balance history will be preserved.')) return
    setBusy(true); setError('')
    try { await deactivateAccount(accessToken, organizationId, id); navigate(`/accounts?organizationId=${organizationId}`, { replace: true }) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to deactivate account.') }
    finally { setBusy(false) }
  }
  if (loading) return <section className="accounts-page"><div className="org-panel account-state" role="status" aria-busy="true">Loading account…</div></section>
  if (!account) return <section className="accounts-page"><p className="org-message org-error" role="alert">{error || 'Account not found.'}</p><Link to="/accounts" className="secondary-button">Back to accounts</Link></section>
  return <section className="accounts-page"><div className="account-back"><Link to={`/accounts?organizationId=${organizationId}`}>← Accounts</Link></div>
    <header className="page-heading account-heading"><div><span className="eyebrow">ACCOUNT DETAILS</span><h1>{account.name}</h1><p>{account.institution_name || 'No institution'} · {account.currency}{account.account_number_masked ? ` · ${maskAccountNumber(account.account_number_masked)}` : ''}</p></div><div className="account-detail-actions"><span className={`account-status status-${account.status.toLowerCase()}`}>{account.status.toLowerCase()}</span>{organizations.find((org) => org.id === organizationId)?.role !== 'member' && <><button className="secondary-button" onClick={() => setEditing((value) => !value)}>{editing ? 'Cancel edit' : 'Edit account'}</button>{account.status === 'ACTIVE' && <button className="danger-button" onClick={() => void deactivate()} disabled={busy}>Deactivate</button>}</>}</div></header>
    {error && <p className="org-message org-error" role="alert">{error}</p>}{notice && <p className="org-message org-success" role="status">{notice}</p>}
    {editing && <section className="org-panel account-edit-panel"><h2>Edit account</h2><AccountForm initial={account} busy={busy} onSubmit={(input) => void save(input)} onCancel={() => setEditing(false)} /></section>}
    <div className="account-detail-grid"><section className="org-panel account-current"><span className="eyebrow">CURRENT BALANCE</span><strong>{history[0] ? money(history[0].balance, account.currency) : 'No balance recorded'}</strong><p>{history[0] ? `As of ${new Date(history[0].recorded_at).toLocaleString()}` : 'Record a snapshot to see a current balance.'}</p></section>
      {account.status === 'ACTIVE' && organizations.find((org) => org.id === organizationId)?.role !== 'member' && <section className="org-panel"><h2>Record a balance</h2><form className="account-balance-form" onSubmit={(event) => void addBalance(event)}><label className="org-field">Balance ({account.currency})<input required inputMode="decimal" pattern="-?[0-9]+(\.[0-9]{1,4})?" value={balance} onChange={(event) => setBalance(event.target.value)} /></label><label className="org-field">Available balance ({account.currency})<input inputMode="decimal" pattern="-?[0-9]+(\.[0-9]{1,4})?" value={availableBalance} onChange={(event) => setAvailableBalance(event.target.value)} /></label><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Record snapshot'}</button></form></section>}</div>
    <section className="org-panel account-history"><div className="org-section-heading"><div><h2>Balance history</h2><p>{history.length} {history.length === 1 ? 'snapshot' : 'snapshots'}</p></div></div>{history.length ? <div className="org-table-wrap"><table className="org-table"><thead><tr><th>Recorded</th><th>Balance</th><th>Available</th><th>Source</th></tr></thead><tbody>{history.map((row) => <tr key={row.id}><td>{new Date(row.recorded_at).toLocaleString()}</td><td>{money(row.balance, account.currency)}</td><td>{row.available_balance ? money(row.available_balance, account.currency) : '—'}</td><td>{row.source}</td></tr>)}</tbody></table></div> : <p className="org-muted">No balance snapshots yet.</p>}</section>
  </section>
}
