import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { PageRoute, StudioProgress } from '../types/studio';

interface TopNavProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenAssetGuide: () => void;
  onOpenUpgrade: () => void;
  progress: StudioProgress;
}

export function TopNav({
  activeRoute,
  onNavigate,
  onOpenAssetGuide,
  onOpenUpgrade,
  progress,
}: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="relative z-30 border-b border-white/10 bg-[#09090D]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F472B6]"
        >
          Aura Studio
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F472B6] ${
              activeRoute === 'home'
                ? 'text-white after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:bg-[#EC4899]'
                : 'hover:text-white'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('creator')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F472B6] ${
              activeRoute === 'creator'
                ? 'text-white after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:bg-[#EC4899]'
                : 'hover:text-white'
            }`}
          >
            Create Character
          </button>
          <button
            type="button"
            onClick={() => handleNav('scene')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F472B6] ${
              activeRoute === 'scene'
                ? 'text-white after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:bg-[#EC4899]'
                : 'hover:text-white'
            }`}
          >
            Play Scene
          </button>
          <button
            type="button"
            onClick={onOpenAssetGuide}
            className="py-1 transition-colors hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F472B6]"
          >
            3D Model &amp; Assets
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#EC4899] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#DB2777] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F472B6]"
          >
            {progress.proPreviewEnabled ? 'Studio Pro Active' : 'Studio Pro'}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/5 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#12121A] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                activeRoute === 'home' ? 'bg-[#EC4899]/15 text-[#F472B6]' : 'text-zinc-300'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('creator')}
              className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                activeRoute === 'creator' ? 'bg-[#EC4899]/15 text-[#F472B6]' : 'text-zinc-300'
              }`}
            >
              Create Character
            </button>
            <button
              type="button"
              onClick={() => handleNav('scene')}
              className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                activeRoute === 'scene' ? 'bg-[#EC4899]/15 text-[#F472B6]' : 'text-zinc-300'
              }`}
            >
              Play Scene
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAssetGuide();
              }}
              className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-zinc-300"
            >
              3D Model &amp; Assets
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenUpgrade();
              }}
              className="mt-2 min-h-[44px] rounded-lg bg-[#EC4899] px-4 text-center text-sm font-semibold text-white"
            >
              {progress.proPreviewEnabled ? 'Studio Pro Active' : 'Studio Pro'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
