// Core type definitions for the Memory Games App

export type GameType = 
  | 'memory-match'
  | 'sequence-memory'
  | 'number-recall'
  | 'word-memory'
  | 'pattern-tap'
  | 'sound-memory'
  | 'color-sequence';

export interface GameState {
  gameType: GameType;
  level: number;
  score: number;
  isActive: boolean;
  isComplete: boolean;
  startTime: number;
  endTime?: number;
  currentSequence: any[];
  userInput: any[];
  mistakes: number;
}

export interface GameResult {
  gameType: GameType;
  score: number;
  level: number;
  duration: number;
  accuracy: number;
  timestamp: number;
  mistakes: number;
}

export interface UserStats {
  gamesPlayed: number;
  bestScores: Record<GameType, number>;
  averageScores: Record<GameType, number>;
  totalPlayTime: number;
  streaks: Record<GameType, number>;
  lastPlayed: Record<GameType, number>;
}

export interface GameConfig {
  initialLevel: number;
  maxLevel: number;
  timePerItem: number;
  sequenceStartLength: number;
  gridSize: { rows: number; cols: number };
  difficultyProgression: 'linear' | 'exponential';
}

export interface StorageSchema {
  userStats: UserStats;
  gameResults: GameResult[];
  userPreferences: {
    soundEnabled: boolean;
    theme: 'light' | 'dark';
    difficulty: 'easy' | 'medium' | 'hard';
  };
  gameConfigs: Record<GameType, GameConfig>;
}

// Re-export game-specific types
export * from './games';
export * from './errors';