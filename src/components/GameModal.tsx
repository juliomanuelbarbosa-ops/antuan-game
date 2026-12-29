import React from 'react';
import { ASSET_URLS } from '../game/assets';
import { getStrings } from '../game/i18n';
import {
  ACHIEVEMENTS,
  SECRET_COLLECTIBLES,
  formatDuration,
  getAchievementById,
  getGalleryCompletionPct,
} from '../game/progression';
import {
  HudSnapshot,
  LEVEL_COUNT,
  LEVEL_NAMES,
  OutfitId,
  PlayModeId,
  SaveData,
  UserSettings,
} from '../game/types';

export type ModalKind = 'options' | 'paused' | 'win' | 'gameover' | null;
export type HubTab = 'adventure' | 'settings' | 'achievements' | 'gallery' | 'stats';

interface GameModalProps {
  kind: ModalKind;
  activeTab: HubTab;
  onChangeTab: (tab: HubTab) => void;
  hud: HudSnapshot;
  save: SaveData;
  clasicoPreview: string | null;
  onPrimaryAction: () => void;
  onRestartLevel: () => void;
  onSelectLevel: (level: number) => void;
  onSelectOutfit: (outfit: OutfitId) => void;
  onSelectPlayMode: (playMode: PlayModeId) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetSettings: () => void;
  onBackToTitle: () => void;
}

const HUB_TABS: HubTab[] = ['adventure', 'settings', 'achievements', 'gallery', 'stats'];
const PLAY_MODE_IDS: PlayModeId[] = ['normal', 'challenge', 'speedrun'];

export const GameModal: React.FC<GameModalProps> = ({
  kind,
  activeTab,
  onChangeTab,
  hud,
  save,
  clasicoPreview,
  onPrimaryAction,
  onRestartLevel,
  onSelectLevel,
  onSelectOutfit,
  onSelectPlayMode,
  onUpdateSettings,
  onResetSettings,
  onBackToTitle,
}) => {
  if (!kind) return null;

  const strings = getStrings();
  const isFinalLevel = hud.level >= LEVEL_COUNT;
  const showHubTabs = kind === 'options' || kind === 'paused';

  const OUTFIT_ITEMS: { id: OutfitId; name: string; preview?: string | null }[] = [
    { id: 'clasico', name: strings.outfits.clasico, preview: clasicoPreview },
    { id: 'granjero', name: strings.outfits.granjero, preview: ASSET_URLS.granjero },
    { id: 'gala', name: strings.outfits.gala, preview: ASSET_URLS.gala },
  ];

  let title = strings.modals.optionsTitle;
  let subtitle = strings.modals.optionsSubtitle;
  let primaryLabel = strings.title.play;

  if (kind === 'paused') {
    title = strings.modals.pausedTitle;
    subtitle = `Nivel ${hud.level}: ${hud.levelName} · ${strings.playModes[hud.playMode].label}`;
    primaryLabel = strings.modals.resume;
  } else if (kind === 'gameover') {
    title = strings.modals.gameOverTitle;
    subtitle = hud.checkpointOn
      ? strings.modals.gameOverCheckpoint
      : strings.modals.gameOverNoHearts;
    primaryLabel = hud.checkpointOn ? strings.modals.retryCheckpoint : strings.modals.retry;
  } else if (kind === 'win') {
    title = strings.modals.winTitle;
    subtitle = isFinalLevel
      ? strings.modals.winFinalSubtitle
      : `¡Llegaste al camión El Tortugón en ${hud.levelName}!`;
    primaryLabel = isFinalLevel ? strings.modals.playAgain : strings.modals.nextLevel;
  }

  const galleryPct = getGalleryCompletionPct(save.discoveredSecrets);
  const newAchievementsList = (hud.newAchievements ?? [])
    .map((id) => getAchievementById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const renderAdventureSection = () => (
    <div className="mt-4 space-y-4 text-left">
      {/* Play Mode Selector */}
      <div>
        <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
          Modo de juego
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {PLAY_MODE_IDS.map((pm) => {
            const active = save.playMode === pm;
            return (
              <button
                key={pm}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPlayMode(pm)}
                className={`flex min-h-[54px] cursor-pointer flex-col items-start justify-center rounded-xl border-2 px-2.5 py-1.5 text-left transition-transform active:scale-95 ${
                  active
                    ? 'border-amber-400 bg-amber-600/35 text-amber-100'
                    : 'border-stone-700 bg-[#26201c] text-stone-200 hover:border-amber-500/60'
                }`}
              >
                <span className="font-display text-xs font-bold sm:text-sm">
                  {strings.playModes[pm].label}
                </span>
                <span className="text-[10px] leading-tight text-amber-100/75">
                  {pm === 'normal' ? '3 ♥ Clásico' : pm === 'challenge' ? '1 ♥ Sin errores' : '⏱ Cronómetro'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Outfit Selector */}
      <div>
        <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
          Ropa de Antuan
        </div>
        <div className="grid grid-cols-3 gap-2">
          {OUTFIT_ITEMS.map((item) => {
            const selected = save.outfit === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectOutfit(item.id)}
                className={`flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-2 py-2 text-xs font-extrabold transition-transform active:scale-95 sm:text-sm ${
                  selected
                    ? 'border-amber-400 bg-amber-600/35 text-amber-100 shadow-[0_3px_0_rgba(180,83,9,0.8)]'
                    : 'border-stone-700 bg-[#26201c] text-stone-200 hover:border-amber-500/60'
                }`}
              >
                {item.preview && (
                  <img
                    src={item.preview}
                    alt=""
                    className="h-9 w-7 object-contain"
                    draggable={false}
                  />
                )}
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Level Selector */}
      <div>
        <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
          Niveles ({save.unlocked}/{LEVEL_COUNT} desbloqueados)
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {LEVEL_NAMES.map((name, idx) => {
            const n = idx + 1;
            const locked = n > save.unlocked;
            const best = save.best[n];
            const bestTime = save.stats.bestTimes[n];
            const secretDef = SECRET_COLLECTIBLES.find((s) => s.level === n);
            const hasSecret = Boolean(secretDef && save.discoveredSecrets.includes(secretDef.id));
            const isCurrent = n === hud.level && kind !== 'options';
            return (
              <button
                key={n}
                type="button"
                disabled={locked}
                onClick={() => onSelectLevel(n)}
                className={`flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-2.5 py-1.5 text-left transition-transform active:scale-95 ${
                  locked
                    ? 'cursor-not-allowed border-stone-800 bg-stone-900/60 text-stone-500 opacity-50'
                    : isCurrent
                      ? 'cursor-pointer border-sky-400 bg-sky-900/40 text-amber-50'
                      : 'cursor-pointer border-stone-700 bg-[#26201c] text-amber-50 hover:border-amber-400'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-extrabold leading-tight">
                    {n}. {name}
                  </span>
                  {hasSecret && (
                    <span className="text-[11px]" title="Tesoro secreto encontrado">
                      💎
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-amber-300/90 tabular-nums">
                  {locked
                    ? 'Bloqueado'
                    : best
                      ? `★ ${best}${bestTime ? ` · ${bestTime.toFixed(1)}s` : ''}`
                      : 'Disponible'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {kind === 'options' && (
        <p className="rounded-xl bg-[#251e19] px-3 py-2 text-xs font-semibold text-amber-100/80">
          ▲ Saltar · ★ Poder (embestir en triciclo, cavar con pala o ¡BRRRR! en moto) · En los columpios, salta para impulsarte.
        </p>
      )}
    </div>
  );

  const renderSettingsSection = () => {
    const s = save.settings;
    return (
      <div className="mt-4 space-y-3 text-left">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {/* Music Volume */}
          <label className="rounded-xl border border-stone-700/80 bg-[#26201c] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-100">
              <span>{strings.settings.musicVolume}</span>
              <span className="tabular-nums text-amber-300">{Math.round(s.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(s.musicVolume * 100)}
              onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
              className="mt-1.5 w-full accent-amber-400"
            />
          </label>

          {/* SFX Volume */}
          <label className="rounded-xl border border-stone-700/80 bg-[#26201c] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-100">
              <span>{strings.settings.sfxVolume}</span>
              <span className="tabular-nums text-amber-300">{Math.round(s.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(s.sfxVolume * 100)}
              onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
              className="mt-1.5 w-full accent-amber-400"
            />
          </label>

          {/* Touch Scale */}
          <label className="rounded-xl border border-stone-700/80 bg-[#26201c] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-100">
              <span>{strings.settings.touchScale}</span>
              <span className="tabular-nums text-amber-300">{Math.round(s.touchScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={80}
              max={125}
              step={5}
              value={Math.round(s.touchScale * 100)}
              onChange={(e) => onUpdateSettings({ touchScale: Number(e.target.value) / 100 })}
              className="mt-1.5 w-full accent-sky-400"
            />
          </label>

          {/* Touch Opacity */}
          <label className="rounded-xl border border-stone-700/80 bg-[#26201c] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-amber-100">
              <span>{strings.settings.touchOpacity}</span>
              <span className="tabular-nums text-amber-300">{Math.round(s.touchOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={45}
              max={100}
              step={5}
              value={Math.round(s.touchOpacity * 100)}
              onChange={(e) => onUpdateSettings({ touchOpacity: Number(e.target.value) / 100 })}
              className="mt-1.5 w-full accent-sky-400"
            />
          </label>
        </div>

        {/* Touch Offset */}
        <label className="block rounded-xl border border-stone-700/80 bg-[#26201c] px-3 py-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-100">
            <span>{strings.settings.touchOffset}</span>
            <span className="tabular-nums text-amber-300">+{s.touchOffsetY}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={4}
            value={s.touchOffsetY}
            onChange={(e) => onUpdateSettings({ touchOffsetY: Number(e.target.value) })}
            className="mt-1.5 w-full accent-sky-400"
          />
        </label>

        {/* Toggles Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={s.ambienceEnabled}
            onClick={() => onUpdateSettings({ ambienceEnabled: !s.ambienceEnabled })}
            className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border-2 px-3 py-2 text-xs font-extrabold ${
              s.ambienceEnabled
                ? 'border-emerald-400/80 bg-emerald-950/50 text-emerald-100'
                : 'border-stone-700 bg-[#26201c] text-stone-300'
            }`}
          >
            <span>{strings.settings.ambience}</span>
            <span>{s.ambienceEnabled ? 'SÍ' : 'NO'}</span>
          </button>

          <button
            type="button"
            aria-pressed={s.hapticsEnabled}
            onClick={() => onUpdateSettings({ hapticsEnabled: !s.hapticsEnabled })}
            className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border-2 px-3 py-2 text-xs font-extrabold ${
              s.hapticsEnabled
                ? 'border-emerald-400/80 bg-emerald-950/50 text-emerald-100'
                : 'border-stone-700 bg-[#26201c] text-stone-300'
            }`}
          >
            <span>{strings.settings.haptics}</span>
            <span>{s.hapticsEnabled ? 'SÍ' : 'NO'}</span>
          </button>
        </div>

        {/* Handedness Swap */}
        <div className="rounded-xl border border-stone-700/80 bg-[#26201c] p-2.5">
          <div className="mb-1.5 text-xs font-bold text-amber-100">{strings.settings.handedness}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={s.touchHandedness === 'right'}
              onClick={() => onUpdateSettings({ touchHandedness: 'right' })}
              className={`min-h-[40px] cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-bold ${
                s.touchHandedness === 'right'
                  ? 'border-amber-400 bg-amber-600/35 text-amber-100'
                  : 'border-stone-700 bg-[#1c1613] text-stone-300'
              }`}
            >
              Diestro (Izq mover)
            </button>
            <button
              type="button"
              aria-pressed={s.touchHandedness === 'left'}
              onClick={() => onUpdateSettings({ touchHandedness: 'left' })}
              className={`min-h-[40px] cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-bold ${
                s.touchHandedness === 'left'
                  ? 'border-amber-400 bg-amber-600/35 text-amber-100'
                  : 'border-stone-700 bg-[#1c1613] text-stone-300'
              }`}
            >
              Zurdo (Der mover)
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onResetSettings}
            className="cursor-pointer rounded-lg border border-stone-600 bg-stone-800 px-3 py-1.5 text-xs font-bold text-stone-200 hover:border-amber-400"
          >
            {strings.settings.resetDefaults}
          </button>
        </div>
      </div>
    );
  };

  const renderAchievementsSection = () => (
    <div className="mt-4 text-left">
      <div className="mb-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
        <span>Logros de aventura</span>
        <span className="tabular-nums">
          {save.achievements.length}/{ACHIEVEMENTS.length}
        </span>
      </div>
      <div className="grid max-h-[44dvh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = save.achievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                unlocked
                  ? 'border-amber-400/80 bg-amber-950/35 text-amber-50'
                  : 'border-stone-800 bg-[#221c18] text-stone-400 opacity-75'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${
                  unlocked ? 'bg-amber-500/25' : 'bg-stone-800 grayscale'
                }`}
                aria-hidden="true"
              >
                {ach.icon}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-tight">
                  {ach.title}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug opacity-85">
                  {ach.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderGallerySection = () => (
    <div className="mt-4 text-left">
      <div className="mb-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-amber-300/90">
        <span>Galería de tesoros secretos</span>
        <span className="tabular-nums">
          {save.discoveredSecrets.length}/{SECRET_COLLECTIBLES.length} ({galleryPct}%)
        </span>
      </div>
      <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-stone-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-400 to-amber-400 transition-[width] duration-300"
          style={{ width: `${galleryPct}%` }}
        />
      </div>
      <div className="grid max-h-[40dvh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {SECRET_COLLECTIBLES.map((item) => {
          const found = save.discoveredSecrets.includes(item.id);
          return (
            <div
              key={item.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                found
                  ? 'border-purple-400/80 bg-purple-950/35 text-amber-50'
                  : 'border-stone-800 bg-[#221c18] text-stone-400'
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${
                  found ? 'bg-purple-500/25' : 'bg-stone-800'
                }`}
                aria-hidden="true"
              >
                {found ? item.icon : '❓'}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                  Nivel {item.level} · {LEVEL_NAMES[item.level - 1]}
                </div>
                <div className="text-xs font-extrabold leading-tight text-amber-100">
                  {found ? item.title : 'Tesoro oculto ???'}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug opacity-85">
                  {found
                    ? item.lore
                    : 'Explora rutas altas o cámaras ocultas en este nivel para descubrirlo.'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStatsSection = () => {
    const st = save.stats;
    const tiles = [
      { label: 'Tiempo jugado', value: formatDuration(st.totalPlaySeconds) },
      { label: 'Niveles ganados', value: String(st.levelsCompleted) },
      { label: 'Estrellas totales', value: String(st.starsCollected) },
      { label: 'Distancia', value: `${st.distanceMeters} m` },
      { label: 'Sesiones', value: String(st.sessions) },
      { label: 'Caídas / Ko', value: String(st.deaths) },
      { label: 'Logros', value: `${save.achievements.length}/${ACHIEVEMENTS.length}` },
      { label: 'Tesoros', value: `${save.discoveredSecrets.length}/${SECRET_COLLECTIBLES.length}` },
    ];
    return (
      <div className="mt-4 space-y-3 text-left">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tiles.map((tile) => (
            <div
              key={tile.label}
              className="rounded-xl border border-amber-500/25 bg-[#26201c] px-2.5 py-2 text-center"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400/80">
                {tile.label}
              </div>
              <div className="mt-0.5 font-display text-base font-bold text-amber-50 tabular-nums">
                {tile.value}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-stone-700/80 bg-[#221c18] p-2.5">
          <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300/90">
            Mejores tiempos por nivel
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {LEVEL_NAMES.map((name, idx) => {
              const lvl = idx + 1;
              const t = st.bestTimes[lvl];
              const rank = save.best[lvl];
              return (
                <div
                  key={lvl}
                  className="flex items-center justify-between rounded-lg bg-[#1a1512] px-2 py-1 text-[11px]"
                >
                  <span className="truncate font-bold text-stone-200">
                    {lvl}. {name}
                  </span>
                  <span className="ml-1 shrink-0 font-extrabold text-amber-300 tabular-nums">
                    {t ? `${t.toFixed(1)}s` : rank ?? '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1220]/82 p-3 sm:p-5"
    >
      <div className="w-full max-w-[580px] max-h-[94dvh] overflow-y-auto rounded-3xl border-[3px] border-amber-400 bg-[#1a1512] p-4 text-center shadow-[0_14px_36px_rgba(0,0,0,0.65)] sm:p-5">
        <h2 className="font-display text-2xl font-bold tracking-wide text-amber-300 hud-text-stroke sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1 text-xs font-semibold text-amber-100/85 sm:text-sm">{subtitle}</p>

        {/* Mastery / Progress Metrics for Win, Pause, Game Over */}
        {(kind === 'win' || kind === 'paused' || kind === 'gameover') && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-amber-500/30 bg-[#27201b] px-2 py-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400/80">
                {kind === 'win' ? 'Medalla' : 'Estrellas'}
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-amber-200 tabular-nums sm:text-xl">
                {kind === 'win' ? hud.rank ?? 'BRONCE' : `${hud.stars}/${hud.totalStars}`}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-[#27201b] px-2 py-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400/80">
                {kind === 'win' ? 'Estrellas' : 'Puntos'}
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-amber-50 tabular-nums sm:text-xl">
                {kind === 'win' ? `${hud.stars}/${hud.totalStars}` : hud.score}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-[#27201b] px-2 py-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400/80">
                {kind === 'win' ? 'Tiempo' : 'Nivel'}
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-sky-300 tabular-nums sm:text-xl">
                {kind === 'win' ? `${(hud.clearSeconds ?? 0).toFixed(1)}s` : `${hud.level}/6`}
              </div>
              {kind === 'win' && hud.isNewBestTime && (
                <div className="mt-0.5 text-[10px] font-extrabold text-emerald-300">
                  {strings.modals.newRecord}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Newly Unlocked Achievements on Victory */}
        {kind === 'win' && newAchievementsList.length > 0 && (
          <div className="mt-3 rounded-2xl border border-amber-400/60 bg-amber-950/35 px-3 py-2 text-left">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {strings.modals.achievementUnlocked}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {newAchievementsList.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-[#1a1512] px-2 py-1 text-xs font-bold text-amber-100"
                >
                  <span aria-hidden="true">{a.icon}</span>
                  <span>{a.title}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tab Bar for Options Hub & Pause */}
        {showHubTabs && (
          <div
            role="tablist"
            aria-label="Secciones del menú"
            className="mt-3 flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[#120e0c] p-1"
          >
            {HUB_TABS.map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onChangeTab(tab)}
                  className={`min-h-[36px] flex-1 cursor-pointer rounded-xl px-2 py-1.5 text-xs font-extrabold transition-colors ${
                    selected
                      ? 'bg-amber-500 text-[#1a120b] shadow'
                      : 'text-amber-100/75 hover:bg-stone-800 hover:text-amber-100'
                  }`}
                >
                  {strings.tabs[tab]}
                </button>
              );
            })}
          </div>
        )}

        {/* Tabbed Content */}
        {showHubTabs && activeTab === 'adventure' && renderAdventureSection()}
        {showHubTabs && activeTab === 'settings' && renderSettingsSection()}
        {showHubTabs && activeTab === 'achievements' && renderAchievementsSection()}
        {showHubTabs && activeTab === 'gallery' && renderGallerySection()}
        {showHubTabs && activeTab === 'stats' && renderStatsSection()}

        {/* Primary Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onPrimaryAction();
            }}
            className="min-h-[48px] min-w-[140px] flex-1 cursor-pointer rounded-2xl border-b-4 border-amber-700 bg-amber-500 px-5 py-2.5 font-display text-lg font-bold text-[#1a120b] shadow-md transition-transform hover:bg-amber-400 active:translate-y-0.5"
          >
            {primaryLabel}
          </button>

          {(kind === 'paused' || kind === 'win' || (kind === 'gameover' && hud.checkpointOn)) && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestartLevel();
              }}
              className="min-h-[48px] cursor-pointer rounded-2xl border-b-4 border-sky-800 bg-sky-600 px-4 py-2.5 font-display text-base font-bold text-white transition-transform hover:bg-sky-500 active:translate-y-0.5"
            >
              {strings.modals.restart}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onBackToTitle();
            }}
            className="min-h-[48px] cursor-pointer rounded-2xl border-b-4 border-stone-900 bg-stone-700 px-4 py-2.5 font-display text-base font-bold text-amber-50 transition-transform hover:bg-stone-600 active:translate-y-0.5"
          >
            {strings.modals.backToTitle}
          </button>
        </div>
      </div>
    </div>
  );
};
