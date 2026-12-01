import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/context/useAuth'
import { acceptInvitation, changeRole, createInvitation, createOrganization, listInvitations, listMembers, listOrganizations, removeMember, revokeInvitation, updateOrganization, type Invitation, type Member, type Organization } from '../api/organizations.api'

export function OrganizationsPage() {
  const { accessToken } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [selected, setSelected] = useState('')
  const [members, setMembers] = useState<Member[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [name, setName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [inviteToken, setInviteToken] = useState('')
  const [createdInvite, setCreatedInvite] = useState('')
  const [copyNotice, setCopyNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const current = organizations.find((organization) => organization.id === selected)

  const load = useCallback(async () => {
    if (!accessToken) return
    try {
      const rows = await listOrganizations(accessToken)
      setOrganizations(rows)
      setSelected((currentId) => rows.some((row) => row.id === currentId) ? currentId : rows[0]?.id ?? '')
      setError('')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load organizations.') }
    finally { setLoading(false) }
  }, [accessToken])

  const loadDetail = useCallback(async () => {
    if (!accessToken || !selected) return
    try {
      setMembers(await listMembers(accessToken, selected))
      if (current?.role === 'owner') setInvitations(await listInvitations(accessToken, selected))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load organization details.') }
  }, [accessToken, selected, current])

  useEffect(() => { void Promise.resolve().then(load) }, [load])
  useEffect(() => { void Promise.resolve().then(loadDetail) }, [loadDetail])

  async function submit(action: () => Promise<unknown>, successMessage?: string) {
    setLoading(true)
    setBusy(true); setError(''); setNotice('')
    try { await action(); if (successMessage) setNotice(successMessage); await load(); await loadDetail() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Request could not be completed.') }
    finally { setBusy(false) }
  }

  function createOrg(event: FormEvent) {
    event.preventDefault()
    if (accessToken) void submit(async () => { const org = await createOrganization(accessToken, name); setName(''); setSelected(org.id) }, 'Organization created.')
  }
  function invite(event: FormEvent) {
    event.preventDefault()
    if (accessToken && selected) void submit(async () => { const result = await createInvitation(accessToken, selected, email, role); setEmail(''); setCreatedInvite(result.token) }, 'Invitation created. Share the token securely with the invitee.')
  }
  function renameOrg(event: FormEvent) {
    event.preventDefault()
    if (accessToken && selected) void submit(async () => { await updateOrganization(accessToken, selected, organizationName) }, 'Organization updated.')
  }
  function accept(event: FormEvent) {
    event.preventDefault()
    if (accessToken) void submit(async () => { await acceptInvitation(accessToken, inviteToken.trim()); setInviteToken('') }, 'Invitation accepted.')
  }

  async function copyInviteToken() {
    try {
      await navigator.clipboard.writeText(createdInvite)
      setCopyNotice('Token copied.')
    } catch {
      setCopyNotice('Copy failed. Select and copy the token shown above.')
    }
  }

  return (
    <section className="organization-page">
      <header className="page-heading"><div><span className="eyebrow">ACCESS & COLLABORATION</span><h1>Organizations</h1><p>Manage workspaces, members, and invitations.</p></div></header>
      {error && <p className="org-message org-error" role="alert">{error}</p>}
      {notice && <p className="org-message org-success" role="status">{notice}</p>}
      <div className="org-layout">
        <aside className="org-panel"><h2>Your organizations</h2>
          {loading ? <p className="org-muted" role="status">Loading organizations…</p> : organizations.length ? <label className="org-field">Selected organization<select value={selected} onChange={(event) => setSelected(event.target.value)}>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name} · {org.role}</option>)}</select></label> : <p className="org-muted">You are not a member of an organization yet.</p>}
          <form className="org-form" onSubmit={createOrg}><label className="org-field">Create organization<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={255} required placeholder="Organization name" /></label><button className="primary-button" disabled={busy}>Create organization</button></form>
          <form className="org-form" onSubmit={accept}><label className="org-field">Accept invitation<input value={inviteToken} onChange={(event) => setInviteToken(event.target.value)} required placeholder="Invitation token" /></label><button className="secondary-button" disabled={busy}>Join organization</button></form>
        </aside>
        <div className="org-content">
          {current ? <>
            {(current.role === 'owner' || current.role === 'admin') && <div className="org-panel"><h2>Organization settings</h2><form className="org-invite-form" onSubmit={renameOrg}><label className="org-field">Organization name<input value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} minLength={2} maxLength={255} required placeholder={current.name} /></label><span /><button className="secondary-button" disabled={busy}>Save name</button></form></div>}
            <div className="org-panel org-members"><div className="org-section-heading"><div><h2>{current.name}</h2><p>{members.length} {members.length === 1 ? 'member' : 'members'}</p></div><span className="role-pill">{current.role}</span></div>
              {members.length ? <div className="org-table-wrap"><table className="org-table"><thead><tr><th>Member</th><th>Role</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><strong>{member.first_name} {member.last_name}</strong><small>{member.email}</small></td><td>{member.role}</td><td>{new Date(member.joined_at).toLocaleDateString()}</td><td>{current.role === 'owner' && member.role !== 'owner' && <div className="org-actions"><select aria-label={`Role for ${member.email}`} value={member.role} onChange={(event) => accessToken && void submit(() => changeRole(accessToken, selected, member.id, event.target.value), 'Member role updated.')}><option value="member">Member</option><option value="admin">Admin</option></select><button className="text-button" onClick={() => accessToken && void submit(() => removeMember(accessToken, selected, member.id), 'Member removed.')}>Remove</button></div>}</td></tr>)}</tbody></table></div> : <p className="org-muted">No active members found.</p>}
            </div>
            {current.role === 'owner' && <div className="org-panel"><h2>Invite a member</h2><form className="org-invite-form" onSubmit={invite}><label className="org-field">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label className="org-field">Role<select value={role} onChange={(event) => setRole(event.target.value)}><option value="member">Member</option><option value="admin">Admin</option></select></label><button className="primary-button" disabled={busy}>Create invitation</button></form>
              {createdInvite && <div className="invite-token" role="status"><p>Invitation token (shown once):</p><code>{createdInvite}</code><button className="secondary-button" type="button" onClick={() => void copyInviteToken()}>Copy token</button>{copyNotice && <small>{copyNotice}</small>}</div>}
              {invitations.length > 0 && <div className="org-invitation-list"><h3>Pending invitations</h3>{invitations.map((item) => <div className="org-invitation" key={item.id}><span>{item.email}<small>{item.role} · expires {new Date(item.expires_at).toLocaleDateString()}</small></span><button className="text-button" onClick={() => accessToken && void submit(() => revokeInvitation(accessToken, selected, item.id), 'Invitation revoked.')}>Revoke</button></div>)}</div>}
            </div>}
          </> : <div className="org-panel org-empty"><h2>Set up your workspace</h2><p>Create an organization to invite colleagues and manage access.</p></div>}
        </div>
      </div>
    </section>
  )
}
