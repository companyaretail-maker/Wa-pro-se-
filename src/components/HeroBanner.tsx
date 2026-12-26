import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Shield, Maximize2, CheckCircle2, Download } from 'lucide-react';
import { downloadImageAsFormat, ImageDownloadFormat } from '../utils/imageDownload';

interface HeroBannerProps {
  className?: string;
  variant?: 'full' | 'compact' | 'header';
  showBadges?: boolean;
  onExplore?: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  className = '',
  variant = 'full',
  showBadges = true,
  onExplore,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<ImageDownloadFormat | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const bannerImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (bannerImgRef.current?.complete && bannerImgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, []);

  const handleBannerDownload = async (format: ImageDownloadFormat) => {
    setDownloadingFormat(format);
    setDownloadError(null);
    try {
      await downloadImageAsFormat(
        '/american-pro-se-banner.jpg',
        'american-pro-se-builder-banner',
        format
      );
    } catch (err) {
      console.error('Failed to download banner:', err);
      setDownloadError(`Could not export as .${format.toUpperCase()}`);
    } finally {
      setDownloadingFormat(null);
    }
  };

  if (variant === 'header') {
    return (
      <div className={`relative w-full overflow-hidden rounded-lg border border-[var(--gold-400)]/30 bg-[#0d1210] shadow-xl ${className}`}>
        <picture>
          <img
            ref={bannerImgRef}
            src="/american-pro-se-banner.jpg"
            alt="American Pro Se Builder - 50-State Court Pleading & Self-Help Suite"
            className={`w-full h-auto max-h-[160px] sm:max-h-[200px] object-contain object-center transition-opacity duration-700 ${
              isLoaded ? 'opacity-95' : 'opacity-0'
            }`}
            loading="eager"
            onLoad={() => setIsLoaded(true)}
            onError={() => setIsLoaded(true)}
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1210] via-transparent to-black/30 pointer-events-none" />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`relative w-full overflow-hidden rounded-md border border-[var(--border)] bg-[#0d1210] group ${className}`}>
        <picture>
          <img
            ref={bannerImgRef}
            src="/american-pro-se-banner.jpg"
            alt="American Pro Se Builder Banner"
            className={`w-full h-auto max-h-[140px] object-contain object-center transition-all duration-500 group-hover:scale-[1.01] ${
              isLoaded ? 'opacity-90 group-hover:opacity-100' : 'opacity-0'
            }`}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
            onError={() => setIsLoaded(true)}
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d1210]/60 via-transparent to-[#0d1210]/60 pointer-events-none" />
      </div>
    );
  }

  // Full Hero Variant
  return (
    <>
      <div
        className={`group relative w-full overflow-hidden rounded-xl border border-[var(--gold-400)]/35 bg-[#0a0f0d] shadow-2xl transition-all duration-300 hover:border-[var(--gold-300)]/60 ${className}`}
        style={{
          boxShadow: '0 12px 40px -10px rgba(0, 0, 0, 0.8), 0 0 30px -5px rgba(216, 180, 114, 0.15)',
        }}
      >
        {/* Aspect-ratio container matching 16:9 banner so crest & full headline never crop */}
        <div className="relative w-full aspect-[16/9] max-h-[420px] min-h-[180px] bg-[#0a0f0d] flex items-center justify-center overflow-hidden">
          {/* Skeleton placeholder while loading */}
          {!isLoaded && (
            <div className="absolute inset-0 bg-gradient-to-r from-[#0e1713] via-[#14231d] to-[#0e1713] animate-pulse flex items-center justify-center">
              <span className="text-xs font-mono-code text-[var(--gold-400)] tracking-widest uppercase opacity-60">
                Loading American Pro Se Builder Banner...
              </span>
            </div>
          )}

          <picture className="w-full h-full flex items-center justify-center">
            <img
              ref={bannerImgRef}
              src="/american-pro-se-banner.jpg"
              alt="American Pro Se Builder - 50-State Rights & Court Document Suite"
              className={`w-full h-full object-contain object-center transition-all duration-700 select-none ${
                isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'
              } group-hover:scale-[1.01]`}
              loading="eager"
              onLoad={() => setIsLoaded(true)}
              onError={() => setIsLoaded(true)}
            />
          </picture>

          {/* Lateral edge vignettes to smoothly merge with background */}
          <div className="absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#0a0f0d] via-[#0a0f0d]/40 to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#0a0f0d] via-[#0a0f0d]/40 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0a0f0d] to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />

          {/* Golden Corner Accents */}
          <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[var(--gold-400)]/60 pointer-events-none" />
          <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[var(--gold-400)]/60 pointer-events-none" />
          <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[var(--gold-400)]/60 pointer-events-none" />
          <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[var(--gold-400)]/60 pointer-events-none" />

          {/* Expand/Preview Icon */}
          <button
            onClick={() => setIsModalOpen(true)}
            className="absolute top-3 right-3 p-1.5 rounded bg-black/60 hover:bg-black/90 border border-[var(--gold-400)]/40 text-[var(--gold-300)] opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer shadow-md"
            title="Expand banner"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Bottom Status Ribbon */}
        {showBadges && (
          <div className="px-4 py-2.5 bg-[#0e1613] border-t border-[var(--gold-400)]/20 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono-code">
            <div className="flex items-center gap-2 text-[var(--parchment)]">
              <span className="w-2 h-2 rounded-full bg-[var(--forest-300)] shadow-[0_0_8px_var(--forest-300)]" />
              <span className="font-semibold tracking-wide text-[var(--gold-200)]">
                AMERICAN PRO SE BUILDER
              </span>
              <span className="text-[var(--ink-muted)] hidden sm:inline">•</span>
              <span className="text-[var(--ink-muted)] hidden sm:inline">
                50-State Rights &amp; Court Document Suite
              </span>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[var(--gold-400)]">
              <span className="px-2 py-0.5 rounded bg-black/50 border border-[var(--gold-400)]/30 uppercase tracking-wider">
                RCW 9A.72.085 Verified
              </span>
              <span className="px-2 py-0.5 rounded bg-black/50 border border-[var(--forest-400)]/40 text-[var(--forest-200)] uppercase tracking-wider">
                GR 14 Compliant
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#0d1210] border border-[var(--gold-400)] rounded-xl overflow-hidden shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#111113] border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--gold-400)]" />
                <span className="font-cinzel text-sm font-bold text-[var(--gold-200)] tracking-wide">
                  AMERICAN PRO SE BUILDER • OFFICIAL BANNER
                </span>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-2.5 py-1 text-xs font-mono-code rounded bg-white/5 hover:bg-white/10 text-[var(--ink-muted)] hover:text-white transition-colors cursor-pointer"
              >
                Close [ESC]
              </button>
            </div>
            <div className="p-2 sm:p-4 bg-black flex items-center justify-center">
              <picture>
                <img
                  src="/american-pro-se-banner.jpg"
                  alt="American Pro Se Builder Banner High Resolution"
                  className="w-full h-auto rounded-lg shadow-xl"
                />
              </picture>
            </div>
            <div className="px-4 py-2.5 bg-[#111113] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs font-mono-code text-[var(--ink-muted)]">
              <span className="whitespace-nowrap">
                {downloadError ? (
                  <span className="text-red-400">{downloadError}</span>
                ) : (
                  'Format: High-Resolution 16:9 Banner'
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="flex items-center gap-1 text-[var(--ink-muted)] mr-1 whitespace-nowrap">
                  <Download className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                  <span>Download Banner:</span>
                </span>
                {(['jpg', 'jpeg', 'png'] as ImageDownloadFormat[]).map((fmt) => {
                  const isBusy = downloadingFormat === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleBannerDownload(fmt)}
                      className="px-2.5 py-1 rounded bg-[#161618] hover:bg-[var(--gold-400)]/20 border border-[var(--gold-400)]/40 text-[var(--gold-300)] hover:text-[var(--gold-200)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 uppercase"
                    >
                      {isBusy ? 'Saving...' : fmt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
