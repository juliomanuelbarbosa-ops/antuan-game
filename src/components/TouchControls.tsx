import React, { useEffect, useRef, useState } from 'react';
import { ExtractedUiUrls } from '../game/assets';
import { GameModeId, MODE_ACTION_LABELS, UserSettings } from '../game/types';

export type TouchAction = 'left' | 'right' | 'jump' | 'act';

interface TouchControlsProps {
  visible: boolean;
  mode: GameModeId;
  uiUrls: ExtractedUiUrls;
  settings: UserSettings;
  onPress: (action: TouchAction, pressed: boolean) => void;
}

interface PadButtonProps {
  action: TouchAction;
  label: string;
  imgUrl: string | null;
  fallbackText: string;
  fallbackClass: string;
  baseWidth: number;
  baseHeight: number;
  scale: number;
  hapticsEnabled: boolean;
  highlight?: boolean;
  badgeText?: string | null;
  badgeTone?: 'amber' | 'red';
  onPress: (action: TouchAction, pressed: boolean) => void;
}

const PadButton: React.FC<PadButtonProps> = ({
  action,
  label,
  imgUrl,
  fallbackText,
  fallbackClass,
  baseWidth,
  baseHeight,
  scale,
  hapticsEnabled,
  highlight = false,
  badgeText = null,
  badgeTone = 'amber',
  onPress,
}) => {
  const pointersRef = useRef<Set<number>>(new Set());
  const [active, setActive] = useState(false);

  useEffect(() => {
    const activePointers = pointersRef.current;
    return () => {
      if (activePointers.size > 0) {
        activePointers.clear();
        onPress(action, false);
      }
    };
  }, [action, onPress]);

  const release = (pointerId: number) => {
    pointersRef.current.delete(pointerId);
    if (pointersRef.current.size === 0) {
      setActive(false);
      onPress(action, false);
    }
  };

  const widthPx = Math.round(baseWidth * scale);
  const heightPx = Math.round(baseHeight * scale);

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      data-touch={action}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer events without an active pointer ID
        }
        pointersRef.current.add(e.pointerId);
        setActive(true);
        if (
          hapticsEnabled &&
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          navigator.vibrate(10);
        }
        onPress(action, true);
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => release(e.pointerId)}
      style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
      className={`pointer-events-auto relative flex select-none items-center justify-center touch-none transition-transform duration-75 ${
        active ? 'scale-92 brightness-110' : ''
      } ${highlight ? 'scale-105' : ''}`}
    >
      {badgeText && (
        <span
          className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wide shadow ${
            badgeTone === 'red'
              ? 'border-amber-300 bg-red-600 text-amber-100'
              : 'border-amber-300/90 bg-[#1b1510]/90 text-amber-300'
          }`}
        >
          {badgeText}
        </span>
      )}
      {imgUrl ? (
        <img
          src={imgUrl}
          alt=""
          className="h-full w-full select-none object-contain pointer-events-none"
          draggable={false}
        />
      ) : (
        <span
          className={`flex h-full w-full items-center justify-center rounded-full border-2 border-white/75 font-display text-2xl font-bold text-white ${fallbackClass}`}
        >
          {fallbackText}
        </span>
      )}
    </button>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  mode,
  uiUrls,
  settings,
  onPress,
}) => {
  if (!visible) return null;

  const powerActive = mode !== 0;
  const scale = Math.max(0.8, Math.min(1.25, settings.touchScale));
  const opacity = Math.max(0.45, Math.min(1, settings.touchOpacity));
  const offsetY = Math.max(0, Math.min(40, settings.touchOffsetY));
  const isLeftHanded = settings.touchHandedness === 'left';

  const moveCluster = (
    <div className="flex items-center gap-3 sm:gap-4" data-cluster="move">
      <PadButton
        action="left"
        label="Izquierda"
        imgUrl={uiUrls.btnLeft}
        fallbackText="◀"
        fallbackClass="bg-slate-900/65"
        baseWidth={80}
        baseHeight={70}
        scale={scale}
        hapticsEnabled={settings.hapticsEnabled}
        onPress={onPress}
      />
      <PadButton
        action="right"
        label="Derecha"
        imgUrl={uiUrls.btnRight}
        fallbackText="▶"
        fallbackClass="bg-slate-900/65"
        baseWidth={80}
        baseHeight={70}
        scale={scale}
        hapticsEnabled={settings.hapticsEnabled}
        onPress={onPress}
      />
    </div>
  );

  const actionCluster = (
    <div className="flex items-end gap-3 sm:gap-4" data-cluster="actions">
      <PadButton
        action="act"
        label={`Poder (${MODE_ACTION_LABELS[mode]})`}
        imgUrl={uiUrls.btnPower}
        fallbackText="★"
        fallbackClass="bg-amber-600/80"
        baseWidth={76}
        baseHeight={76}
        scale={scale}
        hapticsEnabled={settings.hapticsEnabled}
        highlight={powerActive}
        badgeText={powerActive ? MODE_ACTION_LABELS[mode] : null}
        badgeTone={mode === 5 ? 'red' : 'amber'}
        onPress={onPress}
      />
      <PadButton
        action="jump"
        label="Saltar"
        imgUrl={uiUrls.btnJump}
        fallbackText="▲"
        fallbackClass="bg-sky-600/80"
        baseWidth={80}
        baseHeight={80}
        scale={scale}
        hapticsEnabled={settings.hapticsEnabled}
        onPress={onPress}
      />
    </div>
  );

  return (
    <div
      data-handedness={settings.touchHandedness}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex items-end justify-between px-4 sm:px-6"
      style={{
        opacity,
        paddingBottom: `calc(max(14px, env(safe-area-inset-bottom)) + ${offsetY}px)`,
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
      }}
    >
      {isLeftHanded ? (
        <>
          {actionCluster}
          {moveCluster}
        </>
      ) : (
        <>
          {moveCluster}
          {actionCluster}
        </>
      )}
    </div>
  );
};
