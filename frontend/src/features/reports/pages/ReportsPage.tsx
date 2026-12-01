import { useState } from 'react'
import { PreviewBanner } from '../../../components/PreviewBanner'
import { WebImage } from '../../../components/WebImage'

interface ReportTemplate {
  id: string
  title: string
  period: string
  format: string
  description: string
  imageUrl: string
}

const reportTemplates: ReportTemplate[] = [
  {
    id: 'rep-1',
    title: 'Executive Financial Summary',
    period: 'Q3 2024 · Illustrative',
    format: 'PDF / CSV',
    description: 'Consolidated balance sheet, net worth trajectory, and cash flow ratios.',
    imageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'rep-2',
    title: 'Portfolio Risk & Attribution',
    period: 'Oct 2024 · Illustrative',
    format: 'PDF / JSON',
    description: 'Sector concentration, Sharpe heuristics, and explainable AI risk factor breakdown.',
    imageUrl: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'rep-3',
    title: 'Compliance & Audit Ledger',
    period: 'Monthly · Illustrative',
    format: 'CSV / XLSX',
    description: 'UTC-timestamped transaction history with ISO 4217 currency codes and review status.',
    imageUrl: 'https://images.unsplash.com/photo-1543286386-713bdd548da4?auto=format&fit=crop&w=700&q=80',
  },
]

export function ReportsPage() {
  const [downloadedId, setDownloadedId] = useState<string | null>(null)

  function handlePreviewExport(report: ReportTemplate) {
    const content = [
      `FinSight AI — ${report.title}`,
      `Period: ${report.period}`,
      `Notice: Illustrative preview export (no live account connected).`,
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${report.id}-preview.txt`
    link.click()
    URL.revokeObjectURL(url)
    setDownloadedId(report.id)
  }

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">REPORTING &amp; EXPORTS</div>
          <h1>Reports</h1>
          <p className="subtitle">
            Generate structured financial summaries and audit-ready exports from your workspace.
          </p>
        </div>
        <span className="snapshot-label">3 templates available</span>
      </section>

      <PreviewBanner />

      <section className="reports-grid" aria-label="Available report templates">
        {reportTemplates.map((report) => (
          <article className="report-card" key={report.id}>
            <WebImage
              src={report.imageUrl}
              alt={report.title}
              className="report-cover"
              fallbackLabel="RPT"
            />
            <div className="report-body">
              <div className="eyebrow" style={{ marginBottom: 0 }}>{report.period}</div>
              <h3>{report.title}</h3>
              <p>{report.description}</p>
              <div className="report-meta">
                <span>Format: {report.format}</span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handlePreviewExport(report)}
                >
                  {downloadedId === report.id ? 'Exported ✓' : 'Export sample'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </>
  )
}
