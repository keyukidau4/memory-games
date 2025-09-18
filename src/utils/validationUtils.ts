// Validation utility functions

import type { GameType, GameState, GameResult, UserStats } from '../types';
import { GAME_TYPES } from './constants';

/**
 * Validate if a string is a valid game type
 */
export const isValidGameType = (gameType: string): gameType is GameType => {
  return Object.values(GAME_TYPES).includes(gameType as GameType);
};

/**
 * Validate game state object
 */
export const validateGameState = (state: any): state is GameState => {
  return (
    typeof state === 'object' &&
    state !== null &&
    isValidGameType(state.gameType) &&
    typeof state.level === 'number' &&
    state.level > 0 &&
    typeof state.score === 'number' &&
    state.score >= 0 &&
    typeof state.isActive === 'boolean' &&
    typeof state.isComplete === 'boolean' &&
    typeof state.startTime === 'number' &&
    Array.isArray(state.currentSequence) &&
    Array.isArray(state.userInput) &&
    typeof state.mistakes === 'number' &&
    state.mistakes >= 0
  );
};

/**
 * Validate game result object
 */
export const validateGameResult = (result: any): result is GameResult => {
  return (
    typeof result === 'object' &&
    result !== null &&
    isValidGameType(result.gameType) &&
    typeof result.score === 'number' &&
    result.score >= 0 &&
    typeof result.level === 'number' &&
    result.level > 0 &&
    typeof result.duration === 'number' &&
    result.duration >= 0 &&
    typeof result.accuracy === 'number' &&
    result.accuracy >= 0 &&
    result.accuracy <= 100 &&
    typeof result.timestamp === 'number' &&
    typeof result.mistakes === 'number' &&
    result.mistakes >= 0
  );
};

/**
 * Validate user statistics object
 */
export const validateUserStats = (stats: any): stats is UserStats => {
  if (typeof stats !== 'object' || stats === null) return false;

  const requiredFields = [
    'gamesPlayed',
    'bestScores',
    'averageScores',
    'totalPlayTime',
    'streaks',
    'lastPlayed'
  ];

  return requiredFields.every(field => field in stats) &&
    typeof stats.gamesPlayed === 'number' &&
    stats.gamesPlayed >= 0 &&
    typeof stats.bestScores === 'object' &&
    typeof stats.averageScores === 'object' &&
    typeof stats.totalPlayTime === 'number' &&
    stats.totalPlayTime >= 0 &&
    typeof stats.streaks === 'object' &&
    typeof stats.lastPlayed === 'object';
};

/**
 * Validate array of game results
 */
export const validateGameResults = (results: any): results is GameResult[] => {
  return Array.isArray(results) && results.every(validateGameResult);
};

/**
 * Validate sequence input for sequence-based games
 */
export const validateSequenceInput = (
  userInput: any[],
  expectedSequence: any[],
  allowPartial: boolean = false
): { isValid: boolean; correctCount: number } => {
  if (!Array.isArray(userInput) || !Array.isArray(expectedSequence)) {
    return { isValid: false, correctCount: 0 };
  }

  if (!allowPartial && userInput.length !== expectedSequence.length) {
    return { isValid: false, correctCount: 0 };
  }

  let correctCount = 0;
  const maxLength = Math.min(userInput.length, expectedSequence.length);

  for (let i = 0; i < maxLength; i++) {
    if (userInput[i] === expectedSequence[i]) {
      correctCount++;
    } else if (!allowPartial) {
      // For strict validation, stop at first mismatch
      break;
    }
  }

  const isValid = allowPartial 
    ? correctCount > 0 
    : correctCount === expectedSequence.length;

  return { isValid, correctCount };
};

/**
 * Validate email format (for potential future features)
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate that a number is within a specific range
 */
export const isInRange = (value: number, min: number, max: number): boolean => {
  return value >= min && value <= max;
};

/**
 * Sanitize user input to prevent XSS
 */
export const sanitizeInput = (input: string): string => {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .trim();
};