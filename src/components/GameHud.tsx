import React from 'react';
import { ExtractedUiUrls } from '../game/assets';
import { HudSnapshot, MODE_NAMES } from '../game/types';

export interface HudToast {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  tone: 'secret' | 'achievement';
}

interface GameHudProps {
  hud: HudSnapshot;
  uiUrls: ExtractedUiUrls;
  muted: boolean;
  musicOn: boolean;
  toast: HudToast | null;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

const HeartSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
    <path
      d="M12 21.2 4.3 13.7A5.1 5.1 0 0 1 11.5 6.5l.5.5.5-.5a5.1 5.1 0 0 1 7.2 7.2L12 21.2Z"
      fill={filled ? '#ef4444' : '#475569'}
      stroke="#231710"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {filled && (
      <path
        d="M7.6 8.6a2.3 2.3 0 0 1 3-.2"
        stroke="#fecaca"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    )}
  </svg>
);

const StarSvg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
    <path
      d="M12 2.4 14.9 8.3l6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4Z"
      fill="#fbbf24"
      stroke="#451a03"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

const MotoBadgeSvg: React.FC = () => (
  <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
    <circle cx="18" cy="18" r="16" fill="#fef2f2" stroke="#dc2626" strokeWidth="2.5" />
    <circle cx="11" cy="23" r="4.2" fill="#111827" />
    <circle cx="25" cy="23" r="4.2" fill="#111827" />
    <circle cx="11" cy="23" r="1.8" fill="#e2e8f0" />
    <circle cx="25" cy="23" r="1.8" fill="#e2e8f0" />
    <path
      d="M9 19 L21 12 L28 18 L22 21 L12 20 Z"
      fill="#dc2626"
      stroke="#2a1a1a"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M18.5 8 L14.5 16 H18 L15.5 22 L22.5 14.5 H19 Z"
      fill="#facc15"
      stroke="#2a1a1a"
      strokeWidth="0.9"
    />
  </svg>
);

function formatSpeedrunClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  uiUrls,
  muted,
  musicOn,
  toast,
  onToggleMusic,
  onToggleMute,
  onPause,
}) => {
  if (hud.screen === 'title' || hud.screen === 'cine') {
    return null;
  }

  const modeBadgeUrl =
    hud.mode === 1
      ? uiUrls.badgeTrike
      : hud.mode === 2
        ? uiUrls.badgeShovel
        : hud.mode === 3
          ? uiUrls.badgeMate
          : hud.mode === 4
            ? uiUrls.badgeDino
            : null;

  const modePct =
    hud.mode !== 0 && hud.modeMaxSeconds > 0
      ? Math.max(0, Math.min(100, (hud.modeSeconds / hud.modeMaxSeconds) * 100))
      : 0;

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top))',
          paddingLeft: 'max(12px, env(safe-area-inset-left))',
          paddingRight: 'max(12px, env(safe-area-inset-right))',
        }}
      >
        {/* Top-Left World-Matched Storybook Status Plaque */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border-2 border-amber-500/85 bg-[#1b1510]/85 px-3 py-1.5 shadow-[0_4px_0_rgba(15,10,6,0.65)]">
          {/* Vitality Hearts */}
          <div className="flex items-center gap-1" aria-label={`Salud ${hud.hp} de ${hud.maxHp}`}>
            {Array.from({ length: hud.maxHp }).map((_, i) => {
              const filled = i < hud.hp;
              const iconSrc = filled ? uiUrls.heartFull : uiUrls.heartEmpty;
              return iconSrc ? (
                <img
                  key={i}
                  src={iconSrc}
                  alt=""
                  className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                  draggable={false}
                />
              ) : (
                <HeartSvg key={i} filled={filled} />
              );
            })}
          </div>

          <div className="h-5 w-0.5 bg-amber-200/20" aria-hidden="true" />

          {/* Stars Counter */}
          <div
            className="flex items-center gap-1.5 font-display text-lg font-bold leading-none text-amber-300 tabular-nums hud-text-stroke sm:text-xl"
            aria-label={`Estrellas ${hud.stars} de ${hud.totalStars}`}
          >
            {uiUrls.star ? (
              <img
                src={uiUrls.star}
                alt=""
                className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                draggable={false}
              />
            ) : (
              <StarSvg />
            )}
            <span>
              {hud.stars}/{hud.totalStars}
            </span>
          </div>

          {hud.secretFoundInRun && (
            <span
              title="Tesoro secreto encontrado"
              aria-label="Tesoro secreto encontrado"
              className="rounded-lg border border-purple-400/75 bg-purple-950/80 px-1.5 py-0.5 text-xs font-extrabold text-amber-200"
            >
              💎
            </span>
          )}

          <div className="h-5 w-0.5 bg-amber-200/20" aria-hidden="true" />

          {/* Active Power-Up / Mode */}
          <div className="flex items-center gap-1.5">
            {hud.mode === 5 ? (
              <MotoBadgeSvg />
            ) : (
              modeBadgeUrl && (
                <img
                  src={modeBadgeUrl}
                  alt=""
                  className="h-7 w-7 object-contain"
                  draggable={false}
                />
              )
            )}
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-display text-xs font-bold tracking-wide sm:text-sm ${
                    hud.mode === 5 ? 'text-red-400' : 'text-sky-300'
                  }`}
                >
                  {MODE_NAMES[hud.mode]}
                </span>
                {hud.mode !== 0 && hud.modeSeconds > 0 && (
                  <span className="text-xs font-extrabold text-amber-200 tabular-nums">
                    {hud.modeSeconds}s
                  </span>
                )}
              </div>
              {hud.mode !== 0 && (
                <div className="mt-0.5 h-1.5 w-20 overflow-hidden rounded-full bg-stone-800">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${
                      hud.mode === 5
                        ? 'bg-gradient-to-r from-red-500 to-amber-400'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${modePct}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="hidden h-5 w-0.5 bg-amber-200/20 sm:block" aria-hidden="true" />

          {/* Level Name */}
          <div className="hidden items-center gap-1.5 sm:flex">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400/90">
              NIVEL {hud.level}
            </span>
            <span className="font-display text-sm font-bold text-amber-50">
              {hud.levelName}
            </span>
          </div>

          {/* Play Mode live indicator: Challenge badge or Speedrun clock */}
          {hud.playMode === 'challenge' && (
            <span
              data-testid="challenge-badge"
              className="rounded-lg border border-red-400/80 bg-red-900/75 px-2 py-0.5 font-display text-[11px] font-bold tracking-wide text-red-100"
            >
              DESAFÍO 1♥
            </span>
          )}
          {hud.playMode === 'speedrun' && (
            <span
              data-testid="speedrun-clock"
              aria-label={`Cronómetro ${formatSpeedrunClock(hud.elapsedSeconds)}`}
              className="rounded-lg border border-sky-400/80 bg-sky-950/85 px-2 py-0.5 font-display text-xs font-bold text-sky-200 tabular-nums"
            >
              ⏱ {formatSpeedrunClock(hud.elapsedSeconds)}
            </span>
          )}
        </div>

        {/* Top-Right Utility Controls (>= 44px touch targets, tabIndex=-1) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={musicOn ? 'Silenciar música' : 'Activar música'}
            title="Música (M)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMusic();
            }}
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-500/80 bg-[#1b1510]/85 text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.7)] transition-transform active:scale-95 ${
              musicOn ? 'opacity-100' : 'opacity-50'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 18V5l12-2v13" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
              {!musicOn && <path d="M3 3l18 18" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" />}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title="Sonido (N)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-500/80 bg-[#1b1510]/85 text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.7)] transition-transform active:scale-95"
          >
            {muted && uiUrls.soundOff ? (
              <img src={uiUrls.soundOff} alt="" className="h-7 w-7 object-contain" draggable={false} />
            ) : !muted && uiUrls.soundOn ? (
              <img src={uiUrls.soundOn} alt="" className="h-7 w-7 object-contain" draggable={false} />
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
                {muted ? (
                  <path d="M22 9l-6 6M16 9l6 6" stroke="#f87171" strokeLinecap="round" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" strokeLinecap="round" />
                )}
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pausa"
            title="Pausa (P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-500/80 bg-[#1b1510]/85 text-amber-100 shadow-[0_3px_0_rgba(15,10,6,0.7)] transition-transform active:scale-95"
          >
            {uiUrls.btnPause ? (
              <img src={uiUrls.btnPause} alt="" className="h-9 w-9 object-contain" draggable={false} />
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1.5" />
                <rect x="14" y="4" width="4" height="16" rx="1.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Non-blocking Achievement / Secret Discovery Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4 sm:top-18"
        >
          <div
            className={`flex items-center gap-2.5 rounded-2xl border-2 px-4 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.55)] ${
              toast.tone === 'secret'
                ? 'border-purple-300 bg-[#241335]/95 text-amber-100'
                : 'border-amber-300 bg-[#1c150f]/95 text-amber-100'
            }`}
          >
            <span className="text-xl leading-none" aria-hidden="true">
              {toast.icon}
            </span>
            <div className="text-left leading-tight">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                {toast.title}
              </div>
              <div className="font-display text-sm font-bold text-white">{toast.subtitle}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
