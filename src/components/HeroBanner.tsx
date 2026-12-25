import React, { useState } from 'react';
import { Sparkles, Shield, Maximize2, CheckCircle2 } from 'lucide-react';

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

  if (variant === 'header') {
    return (
      <div className={`relative w-full overflow-hidden rounded-lg border border-[var(--gold-400)]/30 bg-[#0d1210] shadow-xl ${className}`}>
        <picture>
          <source srcSet="/hero-banner.webp" type="image/webp" />
          <img
            src="/hero-banner.png"
            alt="WA Pro Se Builder - Washington Court Pleading & Self-Help Suite"
            className={`w-full h-auto max-h-[140px] sm:max-h-[180px] object-cover object-center transition-opacity duration-700 ${
              isLoaded ? 'opacity-95' : 'opacity-0'
            }`}
            referrerPolicy="no-referrer"
            loading="eager"
            onLoad={() => setIsLoaded(true)}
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
          <source srcSet="/hero-banner.webp" type="image/webp" />
          <img
            src="/hero-banner.png"
            alt="WA Pro Se Builder Banner"
            className={`w-full h-auto max-h-[120px] object-cover object-center transition-all duration-500 group-hover:scale-[1.01] ${
              isLoaded ? 'opacity-90 group-hover:opacity-100' : 'opacity-0'
            }`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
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
        {/* Aspect-ratio container for crisp responsive rendering (1646x500 banner aspect) */}
        <div className="relative w-full aspect-[3.29/1] max-h-[380px] min-h-[160px] bg-[#0d1210] flex items-center justify-center overflow-hidden">
          {/* Skeleton placeholder while loading */}
          {!isLoaded && (
            <div className="absolute inset-0 bg-gradient-to-r from-[#0e1713] via-[#14231d] to-[#0e1713] animate-pulse flex items-center justify-center">
              <span className="text-xs font-mono-code text-[var(--gold-400)] tracking-widest uppercase opacity-60">
                Loading Washington Pleading Suite Banner...
              </span>
            </div>
          )}

          {/* Picture element with WebP first and PNG fallback */}
          <picture className="w-full h-full">
            <source srcSet="/hero-banner.webp" type="image/webp" />
            <img
              src="/hero-banner.png"
              alt="WA Pro Se Builder - Washington State Court Pleadings & Mandatory Forms"
              className={`w-full h-full object-cover object-center transition-all duration-700 select-none ${
                isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'
              } group-hover:scale-[1.015]`}
              referrerPolicy="no-referrer"
              loading="eager"
              onLoad={() => setIsLoaded(true)}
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
                WA PRO SE BUILDER
              </span>
              <span className="text-[var(--ink-muted)] hidden sm:inline">•</span>
              <span className="text-[var(--ink-muted)] hidden sm:inline">
                Washington State Courts Automated Pleading Engine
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
                  WA PRO SE BUILDER • OFFICIAL BANNER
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
                <source srcSet="/hero-banner.webp" type="image/webp" />
                <img
                  src="/hero-banner.png"
                  alt="WA Pro Se Builder Banner High Resolution"
                  className="w-full h-auto rounded-lg shadow-xl"
                  referrerPolicy="no-referrer"
                />
              </picture>
            </div>
            <div className="px-4 py-2.5 bg-[#111113] border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--ink-muted)]">
              <span>Resolution: 1646 × 500 px • Format: WebP / PNG</span>
              <a
                href="/hero-banner.png"
                download="wa-pro-se-hero-banner.png"
                className="text-[var(--gold-400)] hover:underline flex items-center gap-1"
              >
                Save Original Image &rarr;
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
