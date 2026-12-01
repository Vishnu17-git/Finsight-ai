import { useState, type ImgHTMLAttributes } from 'react'

interface WebImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string
}

export function WebImage({ src, alt, className = '', fallbackLabel, ...rest }: WebImageProps) {
  const [hasError, setHasError] = useState(false)

  if (!src || hasError) {
    return (
      <div
        className={`web-image-fallback ${className}`.trim()}
        role="img"
        aria-label={alt || fallbackLabel || 'Visual preview'}
      >
        <span>{fallbackLabel || (alt ? alt.slice(0, 2).toUpperCase() : 'FS')}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={rest.loading ?? 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      {...rest}
    />
  )
}
