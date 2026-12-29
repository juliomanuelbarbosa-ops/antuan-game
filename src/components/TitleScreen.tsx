import React from 'react';
import { ASSET_URLS } from '../game/assets';
import { getStrings } from '../game/i18n';
import { ACHIEVEMENTS, SECRET_COLLECTIBLES } from '../game/progression';
import { HubTab } from './GameModal';

interface TitleScreenProps {
  onStart: () => void;
  onContinue: () => void;
  onOpenHub: (tab: HubTab) => void;
  highestUnlocked: number;
  lastLevel: number;
  achievementsCount: number;
  secretsCount: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onContinue,
  onOpenHub,
  highestUnlocked,
  lastLevel,
  achievementsCount,
  secretsCount,
}) => {
  const strings = getStrings();
  const canContinue = highestUnlocked > 1 || lastLevel > 1;

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-[#5ca9e6]"
      style={{
        background:
          'linear-gradient(180deg, #52a7e5 0%, #98d8f5 46%, #74b952 54%, #4f8c35 100%)',
      }}
    >
      {/* Non-intrusive Top-Right Quick Access Bar */}
      <nav
        aria-label="Accesos rápidos de portada"
        className="fixed top-2.5 right-3 z-30 flex flex-wrap items-center justify-end gap-1.5 sm:top-3.5 sm:right-4"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingRight: 'env(safe-area-inset-right)',
        }}
      >
        {canContinue && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onContinue();
            }}
            className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-amber-500 px-3 py-1.5 font-display text-xs font-bold text-[#1a120b] shadow-[0_3px_0_rgba(146,64,14,0.85)] transition-transform hover:bg-amber-400 active:scale-95 sm:text-sm"
          >
            <span>▶</span>
            <span>
              {strings.title.continueLabel} Nv.{lastLevel}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenHub('achievements');
          }}
          className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-amber-400/80 bg-[#1b1510]/85 px-2.5 py-1.5 text-xs font-extrabold text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.75)] transition-transform hover:bg-[#2a2018] active:scale-95"
        >
          <span aria-hidden="true">🏆</span>
          <span>
            {strings.title.achievements} {achievementsCount}/{ACHIEVEMENTS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenHub('gallery');
          }}
          className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-amber-400/80 bg-[#1b1510]/85 px-2.5 py-1.5 text-xs font-extrabold text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.75)] transition-transform hover:bg-[#2a2018] active:scale-95"
        >
          <span aria-hidden="true">💎</span>
          <span>
            {strings.title.gallery} {secretsCount}/{SECRET_COLLECTIBLES.length}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenHub('stats');
          }}
          className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-amber-400/80 bg-[#1b1510]/85 px-2.5 py-1.5 text-xs font-extrabold text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.75)] transition-transform hover:bg-[#2a2018] active:scale-95"
        >
          <span aria-hidden="true">📊</span>
          <span>{strings.title.stats}</span>
        </button>
      </nav>

      {/* Centered 16:9 illustrated cover art with native accessible hotspots aligned to painted buttons */}
      <div
        className="relative w-full max-w-[1280px] aspect-video max-h-full shadow-2xl"
        style={{
          maxWidth: 'min(100vw, calc(100dvh * 16 / 9))',
        }}
      >
        <img
          src={ASSET_URLS.cover}
          alt={strings.appTitle}
          className="block h-full w-full select-none object-contain"
          draggable={false}
        />

        {/* Primary CTA aligned over painted ¡JUGAR! button */}
        <button
          type="button"
          data-start="true"
          aria-label={strings.title.play}
          onClick={(e) => {
            e.currentTarget.blur();
            onStart();
          }}
          className="absolute cursor-pointer rounded-full bg-transparent transition-transform duration-150 hover:bg-amber-200/20 active:scale-95 active:bg-white/30 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{
            left: '38.8%',
            top: '83.5%',
            width: '22.4%',
            height: '13.6%',
          }}
        >
          <span className="sr-only">{strings.title.play}</span>
        </button>

        {/* Secondary CTA aligned over painted OPCIONES button */}
        <button
          type="button"
          data-options="true"
          aria-label={strings.title.options}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenHub('adventure');
          }}
          className="absolute cursor-pointer rounded-full bg-transparent transition-transform duration-150 hover:bg-amber-200/20 active:scale-95 active:bg-white/30 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{
            left: '62.8%',
            top: '84.2%',
            width: '13.8%',
            height: '12.4%',
          }}
        >
          <span className="sr-only">{strings.title.options}</span>
        </button>
      </div>

      {/* Single flat, borderless control hint in bottom safe margin */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-1.5 z-30 flex items-center justify-center px-4 text-center text-[11px] font-bold tracking-wide text-amber-50/95 hud-text-stroke sm:text-xs"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <span>
          {strings.title.controlsHint}
          {highestUnlocked > 1 ? ` · ${highestUnlocked}/6 Niveles` : ''}
        </span>
      </div>
    </div>
  );
};
