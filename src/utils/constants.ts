// Application constants

export const GAME_TYPES = {
  MEMORY_MATCH: 'memory-match',
  SEQUENCE_MEMORY: 'sequence-memory',
  NUMBER_RECALL: 'number-recall',
  WORD_MEMORY: 'word-memory',
  PATTERN_TAP: 'pattern-tap',
  SOUND_MEMORY: 'sound-memory',
  COLOR_SEQUENCE: 'color-sequence',
} as const;

export const STORAGE_KEYS = {
  USER_STATS: 'memory-games-user-stats',
  GAME_RESULTS: 'memory-games-results',
  USER_PREFERENCES: 'memory-games-preferences',
  GAME_CONFIGS: 'memory-games-configs',
} as const;

export const DEFAULT_GAME_CONFIG = {
  initialLevel: 1,
  maxLevel: 20,
  timePerItem: 1000,
  sequenceStartLength: 3,
  gridSize: { rows: 4, cols: 4 },
  difficultyProgression: 'linear' as const,
};

export const COLORS = [
  { id: 'red', name: 'Red', hex: '#FF0000', rgb: { r: 255, g: 0, b: 0 } },
  { id: 'blue', name: 'Blue', hex: '#0000FF', rgb: { r: 0, g: 0, b: 255 } },
  { id: 'green', name: 'Green', hex: '#00FF00', rgb: { r: 0, g: 255, b: 0 } },
  { id: 'yellow', name: 'Yellow', hex: '#FFFF00', rgb: { r: 255, g: 255, b: 0 } },
  { id: 'purple', name: 'Purple', hex: '#800080', rgb: { r: 128, g: 0, b: 128 } },
  { id: 'orange', name: 'Orange', hex: '#FFA500', rgb: { r: 255, g: 165, b: 0 } },
];

export const SOUND_FREQUENCIES = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  349.23, // F4
  392.00, // G4
  440.00, // A4
  493.88, // B4
];