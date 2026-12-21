import { useState, useCallback } from 'react'
import { ImageOff, Loader2 } from 'lucide-react'

function MediaFrameInner({
  src,
  alt,
  fit = 'contain',
  fallbackSrc = '',
  className = '',
  imgClassName = '',
  objectPosition = 'center center',
  loading = 'lazy',
  fetchPriority = 'auto',
}) {
  const [currentSrc, setCurrentSrc] = useState(src)
  const [status, setStatus] = useState(src ? 'loading' : 'error')
  const [triedFallback, setTriedFallback] = useState(false)

  const handleImgRef = useCallback((el) => {
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('loaded')
    }
  }, [])

  const handleLoad = () => {
    setStatus('loaded')
  }

  const handleError = () => {
    if (fallbackSrc && !triedFallback && currentSrc !== fallbackSrc) {
      setTriedFallback(true)
      setCurrentSrc(fallbackSrc)
      setStatus('loading')
      return
    }
    setStatus('error')
  }

  const fitClass =
    fit === 'cover'
      ? 'w-full h-full object-cover'
      : 'max-w-full max-h-full w-auto h-auto object-contain'

  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      {status === 'loading' && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-white/[0.02]"
          aria-hidden="true"
        >
          <Loader2 size={20} className="text-[#F64124]/70 animate-spin" />
        </div>
      )}

      {status === 'error' ? (
        <div className="flex flex-col items-center justify-center gap-1.5 text-center p-4 text-white/45">
          <ImageOff size={22} className="text-[#F64124]/60" aria-hidden="true" />
          <span className="text-xs font-medium">Image unavailable</span>
        </div>
      ) : (
        <img
          ref={handleImgRef}
          src={currentSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
          onLoad={handleLoad}
          onError={handleError}
          className={`block transition-opacity duration-200 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          } ${fitClass} ${imgClassName}`}
          style={{ objectPosition }}
        />
      )}
    </div>
  )
}

/**
 * MediaFrame — Reusable responsive image container
 *
 * Keyed by `src` so switching carousel/lightbox slides resets load state cleanly.
 */
export default function MediaFrame(props) {
  return <MediaFrameInner key={props.src} {...props} />
}
