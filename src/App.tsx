import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud, HudToast } from './components/GameHud';
import { GameModal, HubTab, ModalKind } from './components/GameModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchAction, TouchControls } from './components/TouchControls';
import {
  ExtractedUiUrls,
  GameAssets,
  createEmptyAssets,
  loadGameAssets,
} from './game/assets';
import { AudioEngine } from './game/audio';
import { getStrings } from './game/i18n';
import { LEVEL_THEMES, buildLevel } from './game/levels';
import {
  ParticlePool,
  SimulationState,
  computeRank,
  createInput,
  createPlayer,
  createSimulation,
  getModeMaxDurationFrames,
  stepSimulation,
} from './game/physics';
import { getAchievementById, getSecretById } from './game/progression';
import { renderGame } from './game/renderer';
import {
  createDefaultSettings,
  loadSave,
  persistSave,
  recordLevelCompletion,
  recordLiveProgress,
  recordSessionStart,
} from './game/storage';
import {
  AppScreenState,
  FIXED_STEP_MS,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameModeId,
  HudSnapshot,
  LEVEL_COUNT,
  MAX_STEPS_PER_FRAME,
  OutfitId,
  PlayModeId,
  SaveData,
  UserSettings,
} from './game/types';

const KEY_MAP: Record<string, 'left' | 'right' | 'jump' | 'act' | 'down'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'down',
  KeyS: 'down',
  ShiftLeft: 'act',
  ShiftRight: 'act',
  KeyE: 'act',
  KeyX: 'act',
  KeyZ: 'act',
  KeyK: 'act',
  KeyF: 'act',
};

const VALID_PLAY_MODES: PlayModeId[] = ['normal', 'challenge', 'speedrun'];

function mapScreenToDataset(screen: AppScreenState): 'title' | 'playing' | 'paused' | 'gameover' {
  if (screen === 'title') return 'title';
  if (screen === 'paused') return 'paused';
  if (screen === 'win' || screen === 'gameover') return 'gameover';
  return 'playing';
}

export function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [modalKind, setModalKind] = useState<ModalKind>(null);
  const [hubTab, setHubTab] = useState<HubTab>('adventure');
  const [uiUrls, setUiUrls] = useState<ExtractedUiUrls>(() => createEmptyAssets().uiUrls);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [toast, setToast] = useState<HudToast | null>(null);

  const initialLevel = buildLevel(1);
  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'title',
    level: 1,
    levelName: initialLevel.name,
    playMode: save.playMode,
    hp: save.playMode === 'challenge' ? 1 : 3,
    maxHp: save.playMode === 'challenge' ? 1 : 3,
    stars: 0,
    totalStars: initialLevel.total,
    score: 0,
    mode: 0,
    modeSeconds: 0,
    modeMaxSeconds: 0,
    elapsedSeconds: 0,
    checkpointOn: false,
    secretFoundInRun: false,
  });

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimulationState>(createSimulation(initialLevel, 0, save.playMode));
  const inputRef = useRef(createInput());
  const particlesRef = useRef(new ParticlePool(180));
  const assetsRef = useRef<GameAssets>(createEmptyAssets());
  const audioRef = useRef<AudioEngine | null>(null);
  const screenRef = useRef<AppScreenState>('title');
  const modalRef = useRef<ModalKind>(null);
  const saveRef = useRef<SaveData>(save);
  const levelStartScoreRef = useRef<number>(0);
  const dirtyRef = useRef<boolean>(true);
  const viewWidthRef = useRef<number>(GAME_WIDTH);
  const flushedTimeFramesRef = useRef<number>(0);
  const flushedDistPxRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef<number>(1);
  const gamepadStateRef = useRef({
    left: false,
    right: false,
    jump: false,
    act: false,
    pause: false,
    active: false,
  });

  const rafIdRef = useRef<number>(0);
  const scheduleFrameRef = useRef<() => void>(() => {});

  const showToast = useCallback(
    (title: string, subtitle: string, icon: string, tone: 'secret' | 'achievement') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: toastSeqRef.current++, title, subtitle, icon, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3200);
    },
    []
  );

  // Sync refs and audio preferences with React save state
  useEffect(() => {
    saveRef.current = save;
    dirtyRef.current = true;
    scheduleFrameRef.current();
    audioRef.current?.setPreferences(
      save.muted,
      save.music,
      save.settings.musicVolume,
      save.settings.sfxVolume,
      save.settings.ambienceEnabled
    );
  }, [save]);

  useEffect(() => {
    modalRef.current = modalKind;
  }, [modalKind]);

  const syncBodyDataset = useCallback((screen: AppScreenState) => {
    document.body.dataset.state = mapScreenToDataset(screen);
  }, []);

  const clearInputs = useCallback(() => {
    const inp = inputRef.current;
    inp.left = false;
    inp.right = false;
    inp.jump = false;
    inp.act = false;
    inp.down = false;
    inp.jumpBuf = 0;
    inp.jumpReleased = false;
    inp.actPressed = false;
  }, []);

  const flushRunMetrics = useCallback(() => {
    const sim = simRef.current;
    const framesDelta = Math.max(0, sim.time - flushedTimeFramesRef.current);
    const distDeltaPx = Math.max(0, sim.distancePx - flushedDistPxRef.current);
    const secsDelta = Math.floor(framesDelta / 60);
    const metersDelta = Math.floor(distDeltaPx / 32);
    if (secsDelta <= 0 && metersDelta <= 0) return;
    flushedTimeFramesRef.current += secsDelta * 60;
    flushedDistPxRef.current += metersDelta * 32;
    const res = recordLiveProgress(saveRef.current, {
      playSecondsDelta: secsDelta,
      distanceMetersDelta: metersDelta,
    });
    saveRef.current = res.save;
    setSave(res.save);
  }, []);

  const pushHudSnapshot = useCallback(
    (screenOverride?: AppScreenState, extra?: Partial<HudSnapshot>) => {
      const sim = simRef.current;
      const screen = screenOverride ?? screenRef.current;
      const modeSecs = sim.player.mt > 0 ? Math.ceil(sim.player.mt / 60) : 0;
      const maxFrames = getModeMaxDurationFrames(sim.player.mode);
      const modeMaxSecs = maxFrames > 0 ? Math.ceil(maxFrames / 60) : 0;
      // 5Hz (0.2s) speedrun timer precision avoids unnecessary React churn during fast runs
      const elapsedStep = Math.floor((sim.time / 60) * 5) / 5;
      const secretFoundInRun = Boolean(sim.secretFoundId);

      setHud((prev) => {
        const speedrunClockChanged =
          sim.playMode === 'speedrun' && prev.elapsedSeconds !== elapsedStep;
        if (
          !extra &&
          !speedrunClockChanged &&
          prev.screen === screen &&
          prev.level === sim.level.n &&
          prev.playMode === sim.playMode &&
          prev.hp === sim.player.hp &&
          prev.maxHp === sim.player.maxHp &&
          prev.stars === sim.stars &&
          prev.score === sim.score &&
          prev.mode === sim.player.mode &&
          prev.modeSeconds === modeSecs &&
          prev.checkpointOn === sim.level.cp.on &&
          prev.secretFoundInRun === secretFoundInRun
        ) {
          return prev;
        }
        return {
          screen,
          level: sim.level.n,
          levelName: sim.level.name,
          playMode: sim.playMode,
          hp: sim.player.hp,
          maxHp: sim.player.maxHp,
          stars: sim.stars,
          totalStars: sim.level.total,
          score: sim.score,
          mode: sim.player.mode,
          modeSeconds: modeSecs,
          modeMaxSeconds: modeMaxSecs,
          elapsedSeconds: elapsedStep,
          checkpointOn: sim.level.cp.on,
          secretFoundInRun,
          rank: extra && 'rank' in extra ? extra.rank : prev.rank,
          clearSeconds: extra && 'clearSeconds' in extra ? extra.clearSeconds : prev.clearSeconds,
          isNewBestTime:
            extra && 'isNewBestTime' in extra ? extra.isNewBestTime : prev.isNewBestTime,
          newAchievements:
            extra && 'newAchievements' in extra ? extra.newAchievements : prev.newAchievements,
        };
      });
    },
    []
  );

  const startLevel = useCallback(
    (
      levelNum: number,
      resetTotalScore = false,
      fromGesture = true,
      playModeOverride?: PlayModeId
    ) => {
      if (fromGesture) {
        audioRef.current?.init();
      }
      flushRunMetrics();
      const clamped = Math.max(1, Math.min(LEVEL_COUNT, levelNum));
      const modeToUse = playModeOverride ?? saveRef.current.playMode;
      const baseScore = resetTotalScore ? 0 : simRef.current.score;
      levelStartScoreRef.current = baseScore;
      const lvl = buildLevel(clamped);
      const seed = (clamped * 2654435761 + 1337) >>> 0;
      simRef.current = createSimulation(lvl, baseScore, modeToUse, seed);
      flushedTimeFramesRef.current = 0;
      flushedDistPxRef.current = 0;
      particlesRef.current.clear();
      clearInputs();

      // Remember last selected level for "Continuar"
      if (saveRef.current.lastLevel !== clamped) {
        const updated = { ...saveRef.current, lastLevel: clamped };
        saveRef.current = updated;
        persistSave(updated);
        setSave(updated);
      }

      screenRef.current = 'playing';
      setModalKind(null);
      dirtyRef.current = true;
      syncBodyDataset('playing');
      audioRef.current?.setPlaybackState(clamped, true);
      pushHudSnapshot('playing', {
        rank: undefined,
        clearSeconds: undefined,
        isNewBestTime: false,
        newAchievements: [],
      });
      scheduleFrameRef.current();
      canvasRef.current?.focus();
    },
    [clearInputs, flushRunMetrics, pushHudSnapshot, syncBodyDataset]
  );

  const finishLevel = useCallback(() => {
    const sim = simRef.current;
    flushRunMetrics();
    sim.ending = null;
    sim.status = 'win';
    screenRef.current = 'win';
    dirtyRef.current = true;
    syncBodyDataset('win');
    audioRef.current?.setPlaybackState(sim.level.n, false);
    audioRef.current?.playWin();

    const rank = computeRank(sim.stars, sim.level.total);
    const clearSeconds = sim.time / 60;
    const remainingMeters = Math.max(0, Math.floor((sim.distancePx - flushedDistPxRef.current) / 32));
    flushedDistPxRef.current = sim.distancePx;

    const result = recordLevelCompletion(saveRef.current, {
      level: sim.level.n,
      rank,
      stars: sim.stars,
      score: sim.score,
      clearSeconds,
      damageTaken: sim.damageTaken,
      playMode: sim.playMode,
      distanceMeters: remainingMeters,
    });
    saveRef.current = result.save;
    setSave(result.save);

    clearInputs();
    setModalKind('win');
    pushHudSnapshot('win', {
      rank,
      clearSeconds,
      isNewBestTime: result.isNewBestTime,
      newAchievements: result.newAchievements,
    });
    scheduleFrameRef.current();
  }, [clearInputs, flushRunMetrics, pushHudSnapshot, syncBodyDataset]);

  const handlePause = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    flushRunMetrics();
    screenRef.current = 'paused';
    dirtyRef.current = true;
    syncBodyDataset('paused');
    audioRef.current?.setPlaybackState(simRef.current.level.n, false);
    clearInputs();
    setHubTab('adventure');
    setModalKind('paused');
    pushHudSnapshot('paused');
    scheduleFrameRef.current();
  }, [clearInputs, flushRunMetrics, pushHudSnapshot, syncBodyDataset]);

  const handleResume = useCallback(() => {
    if (screenRef.current !== 'paused') return;
    audioRef.current?.init();
    screenRef.current = 'playing';
    dirtyRef.current = true;
    syncBodyDataset('playing');
    audioRef.current?.setPlaybackState(simRef.current.level.n, true);
    clearInputs();
    setModalKind(null);
    pushHudSnapshot('playing');
    scheduleFrameRef.current();
    canvasRef.current?.focus();
  }, [clearInputs, pushHudSnapshot, syncBodyDataset]);

  const handleToTitle = useCallback(() => {
    flushRunMetrics();
    screenRef.current = 'title';
    syncBodyDataset('title');
    audioRef.current?.setPlaybackState(simRef.current.level.n, false);
    clearInputs();
    setModalKind(null);
    pushHudSnapshot('title');
  }, [clearInputs, flushRunMetrics, pushHudSnapshot, syncBodyDataset]);

  const handleOpenHub = useCallback(
    (tab: HubTab) => {
      audioRef.current?.init();
      clearInputs();
      setHubTab(tab);
      setModalKind('options');
    },
    [clearInputs]
  );

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const next = { ...prev, muted: !prev.muted };
      persistSave(next);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    audioRef.current?.init();
    setSave((prev) => {
      const next = { ...prev, music: !prev.music };
      persistSave(next);
      return next;
    });
  }, []);

  const handleSelectOutfit = useCallback((outfit: OutfitId) => {
    setSave((prev) => {
      const next = { ...prev, outfit };
      persistSave(next);
      return next;
    });
  }, []);

  const handleSelectPlayMode = useCallback((playMode: PlayModeId) => {
    setSave((prev) => {
      const next = { ...prev, playMode };
      persistSave(next);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, ...patch },
      };
      persistSave(next);
      return next;
    });
  }, []);

  const handleResetSettings = useCallback(() => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: createDefaultSettings(),
      };
      persistSave(next);
      return next;
    });
  }, []);

  const handlePrimaryModalAction = useCallback(() => {
    const kind = modalRef.current;
    if (kind === 'paused') {
      handleResume();
      return;
    }
    if (kind === 'win') {
      const cur = simRef.current.level.n;
      if (cur >= LEVEL_COUNT) {
        startLevel(1, true);
      } else {
        startLevel(cur + 1, false);
      }
      return;
    }
    if (kind === 'gameover') {
      const sim = simRef.current;
      if (sim.level.cp.on) {
        audioRef.current?.init();
        sim.player = createPlayer(sim.level.cp.x, sim.playMode);
        sim.cam = Math.max(0, sim.player.x - 240);
        sim.status = 'playing';
        screenRef.current = 'playing';
        dirtyRef.current = true;
        syncBodyDataset('playing');
        audioRef.current?.setPlaybackState(sim.level.n, true);
        clearInputs();
        setModalKind(null);
        pushHudSnapshot('playing');
        scheduleFrameRef.current();
        canvasRef.current?.focus();
      } else {
        sim.score = levelStartScoreRef.current;
        startLevel(sim.level.n, false);
      }
      return;
    }
    // Options hub -> launch last unlocked/selected level
    startLevel(saveRef.current.lastLevel || 1, true);
  }, [clearInputs, handleResume, pushHudSnapshot, startLevel, syncBodyDataset]);

  const handleInputEdge = useCallback(
    (action: 'left' | 'right' | 'jump' | 'act' | 'down', pressed: boolean) => {
      const inp = inputRef.current;
      if (pressed && !inp[action]) {
        if (action === 'jump') inp.jumpBuf = 8;
        if (action === 'act' || action === 'down') inp.actPressed = true;
      } else if (!pressed && inp[action] && action === 'jump') {
        inp.jumpReleased = true;
      }
      inp[action] = pressed;
    },
    []
  );

  const handleTouchPress = useCallback(
    (action: TouchAction, pressed: boolean) => {
      if (pressed) audioRef.current?.init();
      handleInputEdge(action, pressed);
    },
    [handleInputEdge]
  );

  // Record session start once on initial mount
  useEffect(() => {
    const updated = recordSessionStart(saveRef.current);
    saveRef.current = updated;
    setSave(updated);
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Mount audio, assets, ResizeObserver, keyboard, Gamepad, visibility/Android lifecycle, and on-demand 60Hz RAF loop once
  useEffect(() => {
    const s = saveRef.current;
    const audio = new AudioEngine(
      s.muted,
      s.music,
      s.settings.musicVolume,
      s.settings.sfxVolume,
      s.settings.ambienceEnabled
    );
    audioRef.current = audio;

    let cancelled = false;
    let last = performance.now();
    let acc = 0;

    const scheduleFrame = () => {
      if (cancelled || rafIdRef.current !== 0) return;
      last = performance.now();
      rafIdRef.current = window.requestAnimationFrame(frameLoop);
    };
    scheduleFrameRef.current = scheduleFrame;

    void loadGameAssets().then((loaded) => {
      if (cancelled) return;
      assetsRef.current = loaded;
      dirtyRef.current = true;
      setUiUrls(loaded.uiUrls);
      scheduleFrame();
    });

    // Check URL params (?autostart=1&level=2&mode=speedrun) for instant start & verification
    const params = new URLSearchParams(window.location.search);
    const paramLevel = Number(params.get('level')) || 1;
    const rawParamMode = params.get('mode') as PlayModeId | null;
    const paramMode =
      rawParamMode && VALID_PLAY_MODES.includes(rawParamMode) ? rawParamMode : undefined;
    if (params.get('autostart') === '1') {
      startLevel(paramLevel, true, false, paramMode);
    } else {
      syncBodyDataset('title');
    }

    // ResizeObserver for edge-to-edge Android landscape fill & portrait hint detection
    const fitCanvas = () => {
      const wrap = wrapRef.current;
      const cv = canvasRef.current;
      if (!wrap || !cv) return;
      const cw = wrap.clientWidth;
      const ch = wrap.clientHeight;
      setIsPortraitMobile(cw < 640 && ch > cw * 1.15);

      const aspect = cw / Math.max(1, ch);
      const logicalW =
        aspect > GAME_WIDTH / GAME_HEIGHT
          ? Math.min(1280, Math.round(GAME_HEIGHT * aspect))
          : GAME_WIDTH;
      viewWidthRef.current = logicalW;

      const scale = Math.min(cw / logicalW, ch / GAME_HEIGHT);
      cv.style.width = `${Math.floor(logicalW * scale)}px`;
      cv.style.height = `${Math.floor(GAME_HEIGHT * scale)}px`;
      const q = scale * Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(logicalW * q));
      cv.height = Math.max(1, Math.round(GAME_HEIGHT * q));
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.setTransform(q, 0, 0, q, 0, 0);
        ctx.imageSmoothingQuality = 'medium';
      }
      dirtyRef.current = true;
      scheduleFrame();
    };

    const ro = new ResizeObserver(fitCanvas);
    if (wrapRef.current) ro.observe(wrapRef.current);
    fitCanvas();

    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current === 'title' && !modalRef.current) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startLevel(1, true);
          return;
        }
      }

      if (
        screenRef.current === 'cine' &&
        (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space')
      ) {
        if (simRef.current.ending && simRef.current.ending.all > 30) {
          e.preventDefault();
          finishLevel();
          return;
        }
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screenRef.current === 'playing') {
          e.preventDefault();
          handlePause();
          return;
        }
        if (screenRef.current === 'paused') {
          e.preventDefault();
          handleResume();
          return;
        }
        if (screenRef.current === 'title' && modalRef.current === 'options') {
          e.preventDefault();
          setModalKind(null);
          return;
        }
      }

      if (e.code === 'KeyM') {
        handleToggleMusic();
        return;
      }
      if (e.code === 'KeyN') {
        handleToggleMute();
        return;
      }

      const mapped = KEY_MAP[e.code];
      if (mapped && screenRef.current === 'playing') {
        e.preventDefault();
        audio.init();
        handleInputEdge(mapped, true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        handleInputEdge(mapped, false);
      }
    };

    const onBlur = () => {
      clearInputs();
    };

    const handleAppBackground = () => {
      audio.suspend();
      clearInputs();
      if (screenRef.current === 'playing') {
        handlePause();
      } else {
        flushRunMetrics();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        handleAppBackground();
      } else {
        audio.resume();
        scheduleFrame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', handleAppBackground);
    document.addEventListener('visibilitychange', onVisibility);

    const pollGamepad = () => {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
      const pads = navigator.getGamepads();
      const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      const prev = gamepadStateRef.current;
      if (!pad) {
        if (prev.active) {
          if (prev.left) handleInputEdge('left', false);
          if (prev.right) handleInputEdge('right', false);
          if (prev.jump) handleInputEdge('jump', false);
          if (prev.act) handleInputEdge('act', false);
          prev.left = false;
          prev.right = false;
          prev.jump = false;
          prev.act = false;
          prev.pause = false;
          prev.active = false;
        }
        return;
      }
      prev.active = true;
      const axX = pad.axes[0] ?? 0;
      const left = axX < -0.35 || Boolean(pad.buttons[14]?.pressed);
      const right = axX > 0.35 || Boolean(pad.buttons[15]?.pressed);
      const jump = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed);
      const act = Boolean(
        pad.buttons[2]?.pressed || pad.buttons[3]?.pressed || pad.buttons[5]?.pressed
      );
      const pause = Boolean(pad.buttons[9]?.pressed);

      if (pause && !prev.pause) {
        if (screenRef.current === 'playing') handlePause();
        else if (screenRef.current === 'paused') handleResume();
      }
      prev.pause = pause;

      if (screenRef.current === 'playing') {
        if (left !== prev.left) handleInputEdge('left', left);
        if (right !== prev.right) handleInputEdge('right', right);
        if (jump !== prev.jump) handleInputEdge('jump', jump);
        if (act !== prev.act) handleInputEdge('act', act);
      }
      prev.left = left;
      prev.right = right;
      prev.jump = jump;
      prev.act = act;
    };

    const recordModeUsage = (mode: GameModeId) => {
      if (mode === 0 || saveRef.current.stats.usedModes.includes(mode)) return;
      const res = recordLiveProgress(saveRef.current, { usedMode: mode });
      saveRef.current = res.save;
      setSave(res.save);
      if (res.newAchievements.length > 0) {
        const first = getAchievementById(res.newAchievements[0]);
        if (first) {
          audio.playAchievement();
          showToast(getStrings().modals.achievementUnlocked, first.title, first.icon, 'achievement');
        }
      }
    };

    function frameLoop(now: number) {
      rafIdRef.current = 0;
      const rawDt = Math.max(0, (now - last) / 1000);
      last = now;

      const curScreen = screenRef.current;
      if (curScreen === 'playing' || curScreen === 'cine') {
        pollGamepad();
        // Clamp frame dt <= 0.05s and cap substeps per frame for 60/90/120Hz displays & suspension safety
        acc += Math.min(rawDt, 0.05) * 1000;
        let steps = 0;
        while (acc >= FIXED_STEP_MS && steps < MAX_STEPS_PER_FRAME) {
          acc -= FIXED_STEP_MS;
          steps++;
          const events = stepSimulation(simRef.current, inputRef.current, particlesRef.current);
          for (const ev of events) {
            switch (ev.type) {
              case 'jump':
              case 'doubleJump':
                audio.playJump();
                break;
              case 'land':
                audio.playLand();
                break;
              case 'bounce':
                audio.playBounce();
                break;
              case 'costume':
                audio.playBounce();
                if (ev.mode !== undefined) {
                  recordModeUsage(ev.mode);
                }
                break;
              case 'star': {
                audio.playStar();
                const starRes = recordLiveProgress(saveRef.current, { starsDelta: 1 });
                saveRef.current = starRes.save;
                setSave(starRes.save);
                break;
              }
              case 'secret': {
                audio.playSecret();
                if (ev.secretId) {
                  const secRes = recordLiveProgress(saveRef.current, {
                    discoveredSecretId: ev.secretId,
                  });
                  saveRef.current = secRes.save;
                  setSave(secRes.save);
                  const secDef = getSecretById(ev.secretId);
                  if (secDef) {
                    showToast(
                      getStrings().modals.secretDiscovered,
                      secDef.title,
                      secDef.icon,
                      'secret'
                    );
                  }
                  if (secRes.newAchievements.length > 0) {
                    audio.playAchievement();
                  }
                }
                break;
              }
              case 'mate':
                audio.playMate();
                recordModeUsage(3);
                break;
              case 'mateBoost':
              case 'checkpoint':
                audio.playMate();
                break;
              case 'dig':
                audio.playDig();
                break;
              case 'dash':
                audio.playDash();
                break;
              case 'roar':
                audio.playDinoRoar();
                break;
              case 'motoPickup':
                audio.playMotoRev();
                recordModeUsage(5);
                break;
              case 'motoRev':
                audio.playMotoRev();
                break;
              case 'motoPurr':
                audio.playMotoPurr();
                break;
              case 'smash':
                audio.playSmash();
                break;
              case 'hurt':
                audio.playHurt();
                break;
              case 'hug':
                audio.playWin();
                break;
              case 'shout':
                audio.playShoutPapa();
                break;
              case 'chomp':
                audio.playChomp();
                break;
              case 'startEnding':
                screenRef.current = 'cine';
                clearInputs();
                pushHudSnapshot('cine');
                break;
              case 'finish':
                finishLevel();
                break;
              case 'gameOver': {
                flushRunMetrics();
                const deathRes = recordLiveProgress(saveRef.current, { deathsDelta: 1 });
                saveRef.current = deathRes.save;
                setSave(deathRes.save);
                screenRef.current = 'gameover';
                dirtyRef.current = true;
                syncBodyDataset('gameover');
                audio.setPlaybackState(simRef.current.level.n, false);
                clearInputs();
                setModalKind('gameover');
                pushHudSnapshot('gameover');
                break;
              }
            }
          }
          if (screenRef.current === 'playing') {
            pushHudSnapshot('playing');
          }
        }
        if (steps >= MAX_STEPS_PER_FRAME) {
          acc = 0;
        }
      } else {
        acc = 0;
      }

      const isActiveSim = screenRef.current === 'playing' || screenRef.current === 'cine';
      if (isActiveSim || dirtyRef.current) {
        const cv = canvasRef.current;
        const ctx = cv?.getContext('2d');
        if (ctx) {
          renderGame(
            ctx,
            simRef.current,
            particlesRef.current,
            assetsRef.current,
            saveRef.current.outfit,
            viewWidthRef.current
          );
        }
        dirtyRef.current = false;
      }

      // Sleep RAF completely when paused/title/win/gameover so idle CPU usage stays at 0%
      if (isActiveSim && !document.hidden) {
        rafIdRef.current = window.requestAnimationFrame(frameLoop);
      }
    }

    scheduleFrame();

    return () => {
      cancelled = true;
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', handleAppBackground);
      document.removeEventListener('visibilitychange', onVisibility);
      audio.destroy();
    };
  }, [
    clearInputs,
    finishLevel,
    flushRunMetrics,
    handleInputEdge,
    handlePause,
    handleResume,
    handleToggleMusic,
    handleToggleMute,
    pushHudSnapshot,
    showToast,
    startLevel,
    syncBodyDataset,
  ]);

  const handleCanvasPointerDown = () => {
    if (screenRef.current === 'cine' && simRef.current.ending && simRef.current.ending.all > 30) {
      finishLevel();
    }
  };

  const activeTheme = LEVEL_THEMES[(hud.level - 1) % LEVEL_THEMES.length] ?? LEVEL_THEMES[0];

  return (
    <div
      ref={wrapRef}
      data-level={hud.level}
      data-stars={hud.stars}
      data-hp={hud.hp}
      data-mode={hud.mode}
      data-playmode={hud.playMode}
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none touch-none"
      style={{
        background: `linear-gradient(180deg, ${activeTheme.sky[0]} 0%, ${activeTheme.sky[0]} 50%, ${activeTheme.ground} 50%, ${activeTheme.ground} 100%)`,
      }}
    >
      {/* Isolated Live 2D Game Canvas */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        onPointerDown={handleCanvasPointerDown}
        aria-label="Pantalla de juego de Las Aventuras de Antuan"
        className="block outline-none"
      />

      {/* Title Screen */}
      {hud.screen === 'title' && !modalKind && (
        <TitleScreen
          onStart={() => startLevel(1, true)}
          onContinue={() => startLevel(save.lastLevel || save.unlocked || 1, true)}
          onOpenHub={handleOpenHub}
          highestUnlocked={save.unlocked}
          lastLevel={save.lastLevel || 1}
          achievementsCount={save.achievements.length}
          secretsCount={save.discoveredSecrets.length}
        />
      )}

      {/* World-Matched Playing HUD */}
      <GameHud
        hud={hud}
        uiUrls={uiUrls}
        muted={save.muted}
        musicOn={save.music}
        toast={toast}
        onToggleMusic={handleToggleMusic}
        onToggleMute={handleToggleMute}
        onPause={handlePause}
      />

      {/* Android Multi-Touch Ergonomic Controls (Customizable Scale / Opacity / Offset / Handedness) */}
      <TouchControls
        visible={hud.screen === 'playing' && !modalKind}
        mode={hud.mode}
        uiUrls={uiUrls}
        settings={save.settings}
        onPress={handleTouchPress}
      />

      {/* Polite non-blocking rotate hint on tall portrait phones during gameplay */}
      {isPortraitMobile && hud.screen === 'playing' && !modalKind && (
        <div className="pointer-events-none fixed inset-x-4 top-20 z-10 flex justify-center">
          <div className="rounded-xl border border-amber-400/70 bg-[#1b1510]/90 px-3 py-1.5 text-center text-xs font-bold text-amber-200 shadow-lg">
            Gira tu Android en horizontal para jugar a pantalla completa
          </div>
        </div>
      )}

      {/* Cutscene skip cue */}
      {hud.screen === 'cine' && (
        <button
          type="button"
          onClick={finishLevel}
          className="fixed right-4 bottom-4 z-20 cursor-pointer rounded-xl border border-amber-400/70 bg-[#1b1510]/85 px-3.5 py-2 text-xs font-extrabold text-amber-200 shadow-md active:scale-95"
        >
          Saltar escena ›
        </button>
      )}

      {/* Tabbed Storybook Hub / Pause / Victory / Game Over Modal */}
      <GameModal
        kind={modalKind}
        activeTab={hubTab}
        onChangeTab={setHubTab}
        hud={hud}
        save={save}
        clasicoPreview={uiUrls.clasicoPreview}
        onPrimaryAction={handlePrimaryModalAction}
        onRestartLevel={() => startLevel(hud.level, false)}
        onSelectLevel={(n) => startLevel(n, true)}
        onSelectOutfit={handleSelectOutfit}
        onSelectPlayMode={handleSelectPlayMode}
        onUpdateSettings={handleUpdateSettings}
        onResetSettings={handleResetSettings}
        onBackToTitle={handleToTitle}
      />
    </div>
  );
}

export default App;
