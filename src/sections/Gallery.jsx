import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronLeft, ChevronRight, Image as ImageIcon, ZoomIn } from 'lucide-react'
import { galleryImages } from '../data/gallery'
import SectionHeader from '../components/SectionHeader'
import MediaFrame from '../components/MediaFrame'
import { EASE_OUT, revealUp, staggerDelay } from '../components/motion'

const categories = ['All', 'Events', 'Workshops', 'Team', 'Competitions', 'Activities']

export default function GallerySection() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const filteredImages = galleryImages.filter((img) =>
    activeCategory === 'All' ? true : img.category === activeCategory
  )

  const openLightbox = (index) => setLightboxIndex(index)
  const closeLightbox = useCallback(() => setLightboxIndex(null), [])

  const navigateLightbox = useCallback(
    (direction) => {
      setLightboxIndex((prev) => {
        if (prev === null || filteredImages.length === 0) return null
        return (prev + direction + filteredImages.length) % filteredImages.length
      })
    },
    [filteredImages.length]
  )

  useEffect(() => {
    if (lightboxIndex === null) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowRight') navigateLightbox(1)
      if (e.key === 'ArrowLeft') navigateLightbox(-1)
    }

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxIndex, closeLightbox, navigateLightbox])

  const activeImage = lightboxIndex !== null ? filteredImages[lightboxIndex] : null

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="section-shell bg-[#0A0A0A] border-t border-white/[0.06]"
    >
      <div className="container-site">
        <SectionHeader
          eyebrow="Snapshots & Moments"
          title="Gallery"
          subtitle="Explore moments from Sairam UiAutomistix Club."
          headingId="gallery-heading"
        />

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6 sm:mb-8">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat)
                  closeLightbox()
                }}
                className="min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors duration-150 focus-ring"
                style={{
                  backgroundColor: isSelected ? '#F64124' : 'rgba(255,255,255,0.03)',
                  color: isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.68)',
                  borderColor: isSelected ? '#F64124' : 'rgba(255,255,255,0.1)',
                }}
              >
                {cat}
              </button>
            )
          })}
        </div>

        {/* Uniform Gallery Grid */}
        {filteredImages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredImages.map((image, idx) => (
              <motion.button
                key={image.id}
                type="button"
                {...revealUp(staggerDelay(idx, 0.03))}
                onClick={() => openLightbox(idx)}
                aria-label={`Open ${image.title} in lightbox`}
                className="surface-card-interactive group text-left overflow-hidden flex flex-col w-full focus-ring"
              >
                <div className="relative w-full aspect-[4/3] bg-[#090909] border-b border-white/[0.08] overflow-hidden">
                  <MediaFrame
                    src={image.imageUrl}
                    alt={image.title}
                    fit="cover"
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                  />

                  <span
                    className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/70 border border-white/15 flex items-center justify-center text-[#F64124]"
                    aria-hidden="true"
                  >
                    <ZoomIn size={15} strokeWidth={2} />
                  </span>
                </div>

                <div className="p-3.5 sm:p-4 flex flex-col gap-1 w-full">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#F64124]">
                    {image.category}
                  </span>
                  <h4 className="text-sm sm:text-[0.95rem] font-semibold text-white leading-snug truncate">
                    {image.title}
                  </h4>
                </div>
              </motion.button>
            ))}
          </div>
        ) : (
          <div className="surface-card text-center py-12 px-4">
            <ImageIcon size={32} className="mx-auto text-white/30 mb-3" aria-hidden="true" />
            <p className="text-white/60 text-sm">No images in this category.</p>
          </div>
        )}
      </div>

      {/* Redesigned Lightbox Modal */}
      <AnimatePresence>
        {activeImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/88 backdrop-blur-md"
            onClick={closeLightbox}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="gallery-lightbox-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative w-full max-w-[780px] max-h-[90dvh] bg-[#131313] border border-white/[0.12] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Fixed Header */}
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#161616] border-b border-white/[0.08] flex-shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F64124]/15 border border-[#F64124]/30 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#F64124] flex-shrink-0">
                    {activeImage.category}
                  </span>
                  <span className="text-xs font-medium text-white/60 tabular-nums flex-shrink-0">
                    {lightboxIndex + 1} / {filteredImages.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white hover:bg-[#F64124]/25 flex items-center justify-center transition-colors focus-ring flex-shrink-0"
                >
                  <X size={17} strokeWidth={2.2} />
                </button>
              </div>

              {/* Dedicated Stable Image Viewer Stage */}
              <div className="w-full h-[clamp(230px,52dvh,480px)] bg-[#090909] p-3 sm:p-5 flex items-center justify-center border-b border-white/[0.08] flex-shrink-0">
                <MediaFrame
                  src={activeImage.imageUrl}
                  alt={activeImage.title}
                  fit="contain"
                  loading="eager"
                  className="w-full h-full"
                  imgClassName="rounded-lg"
                />
              </div>

              {/* Navigation Bar (never overlaps image) */}
              {filteredImages.length > 1 && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#111111] border-b border-white/[0.08] flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateLightbox(-1)}
                    aria-label="Previous image"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring flex-shrink-0"
                  >
                    <ChevronLeft size={18} strokeWidth={2.2} />
                  </button>

                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {filteredImages.map((img, idx) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className="h-2 rounded-full transition-[width,background-color] duration-200 focus-ring"
                        style={{
                          width: idx === lightboxIndex ? '20px' : '8px',
                          backgroundColor: idx === lightboxIndex ? '#F64124' : 'rgba(255,255,255,0.32)',
                        }}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateLightbox(1)}
                    aria-label="Next image"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.12] text-white hover:bg-[#F64124]/20 hover:border-[#F64124]/45 transition-colors focus-ring flex-shrink-0"
                  >
                    <ChevronRight size={18} strokeWidth={2.2} />
                  </button>
                </div>
              )}

              {/* Caption Footer */}
              <div className="p-4 sm:px-6 sm:py-4 text-left overflow-y-auto overscroll-contain">
                <h3
                  id="gallery-lightbox-title"
                  className="text-base sm:text-lg font-semibold text-white leading-snug"
                >
                  {activeImage.title}
                </h3>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
