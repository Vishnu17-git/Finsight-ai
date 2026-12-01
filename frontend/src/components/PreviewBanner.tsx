interface PreviewBannerProps {
  title?: string
  description?: string
}

export function PreviewBanner({
  title = 'Preview workspace',
  description = 'All figures shown below are illustrative sample data and are not connected to a live financial account.',
}: PreviewBannerProps) {
  return (
    <div className="demo-banner" role="note">
      <span className="demo-icon" aria-hidden="true">i</span>
      <p>
        <strong>{title}</strong> · {description}
      </p>
    </div>
  )
}
