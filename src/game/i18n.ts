import { GameModeId, OutfitId, PlayModeId } from './types';

export interface LocaleStrings {
  appTitle: string;
  playModes: Record<PlayModeId, { label: string; description: string }>;
  outfits: Record<OutfitId, string>;
  modes: Record<GameModeId, { name: string; description: string; actionLabel: string }>;
  tabs: {
    adventure: string;
    settings: string;
    achievements: string;
    gallery: string;
    stats: string;
  };
  title: {
    play: string;
    continueLabel: string;
    options: string;
    achievements: string;
    gallery: string;
    stats: string;
    controlsHint: string;
  };
  modals: {
    optionsTitle: string;
    optionsSubtitle: string;
    pausedTitle: string;
    gameOverTitle: string;
    gameOverCheckpoint: string;
    gameOverNoHearts: string;
    winTitle: string;
    winFinalSubtitle: string;
    resume: string;
    restart: string;
    retry: string;
    retryCheckpoint: string;
    nextLevel: string;
    playAgain: string;
    backToTitle: string;
    newRecord: string;
    secretDiscovered: string;
    achievementUnlocked: string;
  };
  settings: {
    musicVolume: string;
    sfxVolume: string;
    ambience: string;
    haptics: string;
    touchScale: string;
    touchOpacity: string;
    touchOffset: string;
    handedness: string;
    rightHanded: string;
    leftHanded: string;
    resetDefaults: string;
  };
}

export const ES_STRINGS: LocaleStrings = {
  appTitle: 'Las Aventuras de Antuan',
  playModes: {
    normal: {
      label: 'Normal',
      description: '3 corazones · Aventura clásica familiar',
    },
    challenge: {
      label: 'Desafío',
      description: '1 corazón · Maestría sin recibir golpes',
    },
    speedrun: {
      label: 'Contrarreloj',
      description: 'Cronómetro en vivo · Supera tu mejor tiempo',
    },
  },
  outfits: {
    clasico: 'Clásico',
    granjero: 'Granjero',
    gala: 'Gala',
  },
  modes: {
    0: {
      name: 'ESTÁNDAR',
      description: 'Explorador ágil',
      actionLabel: 'PODER',
    },
    1: {
      name: 'TRICICLO',
      description: 'Embestida turbo · Rompe arbustos y cercas',
      actionLabel: 'TURBO',
    },
    2: {
      name: 'PALA',
      description: 'Cava tierra con PODER o golpe aéreo',
      actionLabel: 'CAVAR',
    },
    3: {
      name: 'MATE',
      description: 'Súper velocidad, salto e impulso · +1 ♥',
      actionLabel: 'IMPULSO',
    },
    4: {
      name: 'DINO-TIBURÓN',
      description: 'Doble salto, mordida e inmune a pinchos',
      actionLabel: 'RUGIR',
    },
    5: {
      name: 'MOTO ROJA',
      description: '¡Súper Moto Eléctrica Roja! Turbo ¡Brrrr brrrr!',
      actionLabel: '¡BRRRR!',
    },
  },
  tabs: {
    adventure: 'Aventura',
    settings: 'Ajustes',
    achievements: 'Logros',
    gallery: 'Galería',
    stats: 'Estadísticas',
  },
  title: {
    play: '¡Jugar!',
    continueLabel: 'Continuar',
    options: 'Opciones',
    achievements: 'Logros',
    gallery: 'Galería',
    stats: 'Datos',
    controlsHint: 'Flechas / WASD Mover · Espacio Saltar · X / Shift Poder · P Pausa',
  },
  modals: {
    optionsTitle: 'Menú de Aventura',
    optionsSubtitle: 'Personaliza a Antuan, elige modo de juego y explora tu progreso.',
    pausedTitle: 'Pausa',
    gameOverTitle: '¡Oh no, Antuan!',
    gameOverCheckpoint: '¡Ánimo! Puedes seguir desde la bandera de control.',
    gameOverNoHearts: 'Te has quedado sin corazones en el camino.',
    winTitle: '¡A comer, Antuan!',
    winFinalSubtitle: '¡Completaste toda la aventura hasta El Tortugón!',
    resume: 'Seguir',
    restart: 'Reiniciar',
    retry: 'Reintentar',
    retryCheckpoint: 'Desde bandera',
    nextLevel: 'Siguiente nivel',
    playAgain: 'Jugar de nuevo',
    backToTitle: 'Portada',
    newRecord: '¡Nuevo récord!',
    secretDiscovered: '¡Tesoro secreto descubierto!',
    achievementUnlocked: '¡Logro desbloqueado!',
  },
  settings: {
    musicVolume: 'Volumen música (Cumbia)',
    sfxVolume: 'Volumen efectos',
    ambience: 'Sonido ambiental',
    haptics: 'Vibración táctil',
    touchScale: 'Tamaño botones táctiles',
    touchOpacity: 'Opacidad botones',
    touchOffset: 'Altura botones táctiles',
    handedness: 'Distribución táctil',
    rightHanded: 'Diestro (Izq mover · Der saltar)',
    leftHanded: 'Zurdo (Izq saltar · Der mover)',
    resetDefaults: 'Restaurar ajustes',
  },
};

export function getStrings(): LocaleStrings {
  return ES_STRINGS;
}
