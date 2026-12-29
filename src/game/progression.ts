import { GameModeId, LEVEL_COUNT, PlayModeId, RankId, SaveData } from './types';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface SecretCollectibleDef {
  id: string;
  level: number;
  title: string;
  lore: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_clear',
    title: 'Primer Paseo',
    description: 'Completa el Nivel 1: El Camino.',
    icon: '🏁',
  },
  {
    id: 'clear_patio',
    title: 'Maestro de la Pala',
    description: 'Completa el Nivel 2: El Patio.',
    icon: '⛏️',
  },
  {
    id: 'clear_plaza',
    title: 'Rey del Columpio',
    description: 'Completa el Nivel 3: La Plaza.',
    icon: '🌙',
  },
  {
    id: 'clear_playa',
    title: 'Brisa Costeña',
    description: 'Completa el Nivel 4: La Playa.',
    icon: '🏖️',
  },
  {
    id: 'clear_bosque',
    title: 'Explorador Nocturno',
    description: 'Completa el Nivel 5: El Bosque.',
    icon: '🌲',
  },
  {
    id: 'clear_all_levels',
    title: '¡Gran Fiesta en El Tortugón!',
    description: 'Completa los 6 niveles de la aventura.',
    icon: '🏆',
  },
  {
    id: 'gold_stars',
    title: 'Lluvia de Estrellas',
    description: 'Consigue medalla de ORO recogiendo todas las estrellas de un nivel.',
    icon: '⭐',
  },
  {
    id: 'no_damage',
    title: 'Intocable',
    description: 'Completa cualquier nivel sin perder ni un solo corazón.',
    icon: '🛡️',
  },
  {
    id: 'first_secret',
    title: 'Ojo de Explorador',
    description: 'Descubre tu primer tesoro secreto escondido.',
    icon: '💎',
  },
  {
    id: 'all_secrets',
    title: 'Coleccionista Maestro',
    description: 'Encuentra los 6 tesoros secretos de la galería.',
    icon: '👑',
  },
  {
    id: 'power_master',
    title: 'Todos los Poderes',
    description: 'Usa los 5 poderes: Triciclo, Pala, Mate, Dino-Tiburón y Moto Roja.',
    icon: '⚡',
  },
  {
    id: 'moto_turbo',
    title: '¡Brrrr Brrrr Eléctrico!',
    description: 'Conduce la Moto Eléctrica Roja de bonificación.',
    icon: '🏍️',
  },
  {
    id: 'challenge_hero',
    title: 'Héroe de 1 Corazón',
    description: 'Completa un nivel en modo Desafío (1 corazón).',
    icon: '🔥',
  },
  {
    id: 'speed_runner',
    title: 'Relámpago de la Cumbia',
    description: 'Completa un nivel en menos de 45 segundos.',
    icon: '⏱️',
  },
];

export const SECRET_COLLECTIBLES: SecretCollectibleDef[] = [
  {
    id: 'secret_camino',
    level: 1,
    title: 'Bocina Dorada del Barrio',
    lore: 'Escondida en lo alto del cielo del camino, suena al ritmo de la cumbia.',
    icon: '🎺',
  },
  {
    id: 'secret_patio',
    level: 2,
    title: 'Termo Reliquia del Patio',
    lore: 'Enterrado en una cámara oculta bajo tierra firme; solo una buena pala lo revela.',
    icon: '🧉',
  },
  {
    id: 'secret_plaza',
    level: 3,
    title: 'Lucero de la Plaza',
    lore: 'Brilla sobre los columpios nocturnos esperando un salto valiente.',
    icon: '✨',
  },
  {
    id: 'secret_playa',
    level: 4,
    title: 'Caracola Musical',
    lore: 'Guardada en una plataforma alta sobre las olas; si la acercas suena cumbia costeña.',
    icon: '🐚',
  },
  {
    id: 'secret_bosque',
    level: 5,
    title: 'Linterna de Luciérnagas',
    lore: 'Oculta en lo profundo de una cueva secreta del bosque estrellado.',
    icon: '🏮',
  },
  {
    id: 'secret_fiesta',
    level: 6,
    title: 'Corona de El Tortugón',
    lore: 'El tesoro legendario de la fiesta final antes de cenar con la tía.',
    icon: '👑',
  },
];

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function getSecretById(id: string): SecretCollectibleDef | undefined {
  return SECRET_COLLECTIBLES.find((s) => s.id === id);
}

export function getGalleryCompletionPct(discoveredSecrets: string[]): number {
  if (SECRET_COLLECTIBLES.length === 0) return 100;
  const validCount = SECRET_COLLECTIBLES.filter((s) => discoveredSecrets.includes(s.id)).length;
  return Math.round((validCount / SECRET_COLLECTIBLES.length) * 100);
}

export function evaluateLiveAchievements(save: SaveData): string[] {
  const unlocked = new Set(save.achievements);
  const newlyUnlocked: string[] = [];

  const grant = (id: string) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (save.discoveredSecrets.length >= 1) {
    grant('first_secret');
  }
  if (SECRET_COLLECTIBLES.every((s) => save.discoveredSecrets.includes(s.id))) {
    grant('all_secrets');
  }
  if (save.stats.usedModes.includes(5)) {
    grant('moto_turbo');
  }
  const requiredPowers: GameModeId[] = [1, 2, 3, 4, 5];
  if (requiredPowers.every((m) => save.stats.usedModes.includes(m))) {
    grant('power_master');
  }

  return newlyUnlocked;
}

export interface LevelCompletionContext {
  level: number;
  rank: RankId;
  clearSeconds: number;
  damageTaken: number;
  playMode: PlayModeId;
}

export function evaluateLevelAchievements(
  save: SaveData,
  ctx: LevelCompletionContext
): string[] {
  const unlocked = new Set(save.achievements);
  const newlyUnlocked: string[] = [];

  const grant = (id: string) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (ctx.level === 1) grant('first_clear');
  if (ctx.level === 2) grant('clear_patio');
  if (ctx.level === 3) grant('clear_plaza');
  if (ctx.level === 4) grant('clear_playa');
  if (ctx.level === 5) grant('clear_bosque');

  let allCleared = true;
  for (let i = 1; i <= LEVEL_COUNT; i++) {
    if (!save.best[i]) {
      allCleared = false;
      break;
    }
  }
  if (allCleared) grant('clear_all_levels');

  if (ctx.rank === 'ORO') grant('gold_stars');
  if (ctx.damageTaken === 0) grant('no_damage');
  if (ctx.playMode === 'challenge') grant('challenge_hero');
  if (ctx.clearSeconds > 0 && ctx.clearSeconds <= 45) grant('speed_runner');

  // Also include live achievements (secrets, powers, motorbike)
  for (const id of evaluateLiveAchievements(save)) {
    grant(id);
  }

  return newlyUnlocked;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}
