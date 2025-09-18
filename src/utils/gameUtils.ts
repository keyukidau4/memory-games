// Game utility functions

import type { GameType, GameConfig, GameResult } from '../types';
import { DEFAULT_GAME_CONFIG } from './constants';

/**
 * Calculate accuracy percentage based on correct answers and total attempts
 */
export const calculateAccuracy = (correct: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((correct / total) * 100);
};

/**
 * Calculate score based on level, accuracy, and time taken
 */
export const calculateScore = (
  level: number,
  accuracy: number,
  timeTaken: number,
  baseScore: number = 100
): number => {
  const levelMultiplier = level;
  const accuracyMultiplier = accuracy / 100;
  const timeBonus = Math.max(0, 1 - (timeTaken / 60000)); // Bonus for completing under 1 minute
  
  return Math.round(baseScore * levelMultiplier * accuracyMultiplier * (1 + timeBonus));
};

/**
 * Get default configuration for a specific game type
 */
export const getDefaultGameConfig = (gameType: GameType): GameConfig => {
  const configs: Record<GameType, Partial<GameConfig>> = {
    'memory-match': {
      gridSize: { rows: 4, cols: 4 },
      sequenceStartLength: 8, // Number of pairs
    },
    'sequence-memory': {
      gridSize: { rows: 3, cols: 3 },
      sequenceStartLength: 3,
    },
    'number-recall': {
      sequenceStartLength: 3,
      timePerItem: 1500,
    },
    'word-memory': {
      sequenceStartLength: 5,
      timePerItem: 2000,
    },
    'pattern-tap': {
      gridSize: { rows: 4, cols: 4 },
      sequenceStartLength: 3,
    },
    'sound-memory': {
      sequenceStartLength: 3,
      timePerItem: 800,
    },
    'color-sequence': {
      gridSize: { rows: 2, cols: 3 },
      sequenceStartLength: 3,
    },
  };

  return { ...DEFAULT_GAME_CONFIG, ...configs[gameType] };
};

/**
 * Format time duration in milliseconds to readable string
 */
export const formatDuration = (milliseconds: number): string => {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  return `${remainingSeconds}s`;
};

/**
 * Generate a random ID for game elements
 */
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};

/**
 * Shuffle an array using Fisher-Yates algorithm
 */
export const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Check if a game result is a new personal best
 */
export const isNewPersonalBest = (
  result: GameResult,
  previousBest: number
): boolean => {
  return result.score > previousBest;
};

/**
 * Get difficulty level name based on numeric level
 */
export const getDifficultyName = (level: number): string => {
  if (level <= 3) return 'Beginner';
  if (level <= 7) return 'Intermediate';
  if (level <= 12) return 'Advanced';
  if (level <= 17) return 'Expert';
  return 'Master';
};