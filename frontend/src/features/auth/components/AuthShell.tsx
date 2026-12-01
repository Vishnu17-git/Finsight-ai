import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { WebImage } from '../../../components/WebImage'

const AUTH_BACKDROP_URL =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80'

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="FinSight overview">
        <WebImage
          src={AUTH_BACKDROP_URL}
          alt=""
          className="auth-story-bg"
          loading="eager"
          aria-hidden="true"
        />
        <div className="auth-story-scrim" aria-hidden="true" />

        <Link className="auth-brand" to="/login" aria-label="FinSight sign in">
          <span className="brand-mark" aria-hidden="true">F</span>
          <span>finsight<span className="brand-ai">AI</span></span>
        </Link>

        <div className="auth-story-copy">
          <span className="auth-story-kicker">FINANCIAL CLARITY, BUILT AROUND YOU</span>
          <h2>Make every financial decision with a clearer view.</h2>
          <p>
            Unify portfolio analytics, transaction monitoring, and explainable AI risk scoring
            inside one disciplined workspace.
          </p>

          <div className="auth-preview-card" aria-label="Illustrative platform capabilities">
            <div>
              <span>Risk telemetry</span>
              <strong>Explainable</strong>
            </div>
            <div>
              <span>Ledger precision</span>
              <strong>ISO 4217</strong>
            </div>
            <div>
              <span>Access control</span>
              <strong>Workspace</strong>
            </div>
          </div>
        </div>

        <div className="auth-story-foot">
          <span className="auth-live-dot" aria-hidden="true" /> Private workspace access
        </div>
      </section>

      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-mark" aria-hidden="true">F</span>
            <span>finsight<span className="brand-ai">AI</span></span>
          </div>
          <span className="auth-eyebrow">{eyebrow}</span>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
        <p className="auth-legal">
          FinSight AI provides financial intelligence tools, not investment advice.
        </p>
      </section>
    </main>
  )
}
