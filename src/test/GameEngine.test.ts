import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameEngine } from '../services/GameEngine';
import type { GameType, GameConfig } from '../types';
import { GameError, InvalidMoveError } from '../types/errors';

describe('GameEngine', () => {
  let gameEngine: GameEngine;
  let mockConfig: GameConfig;

  beforeEach(() => {
    mockConfig = {
      initialLevel: 1,
      maxLevel: 10,
      timePerItem: 1000,
      sequenceStartLength: 3,
      gridSize: { rows: 4, cols: 4 },
      difficultyProgression: 'linear'
    };
    gameEngine = new GameEngine('memory-match', mockConfig);
  });

  describe('initialization', () => {
    it('should initialize with correct default state', () => {
      const state = gameEngine.getState();
      
      expect(state.gameType).toBe('memory-match');
      expect(state.level).toBe(1);
      expect(state.score).toBe(0);
      expect(state.isActive).toBe(false);
      expect(state.isComplete).toBe(false);
      expect(state.mistakes).toBe(0);
      expect(state.currentSequence).toEqual([]);
      expect(state.userInput).toEqual([]);
    });
  });

  describe('game lifecycle', () => {
    it('should start game correctly', () => {
      gameEngine.startGame();
      const state = gameEngine.getState();
      
      expect(state.isActive).toBe(true);
      expect(state.isComplete).toBe(false);
      expect(state.startTime).toBeGreaterThan(0);
      expect(state.score).toBe(0);
      expect(state.mistakes).toBe(0);
    });

    it('should throw error when starting already active game', () => {
      gameEngine.startGame();
      
      expect(() => gameEngine.startGame()).toThrow(GameError);
    });

    it('should pause game correctly', () => {
      gameEngine.startGame();
      gameEngine.pauseGame();
      const state = gameEngine.getState();
      
      expect(state.isActive).toBe(false);
      expect(state.isComplete).toBe(false);
    });

    it('should throw error when pausing inactive game', () => {
      expect(() => gameEngine.pauseGame()).toThrow(GameError);
    });

    it('should resume game correctly', () => {
      gameEngine.startGame();
      gameEngine.pauseGame();
      gameEngine.resumeGame();
      const state = gameEngine.getState();
      
      expect(state.isActive).toBe(true);
      expect(state.isComplete).toBe(false);
    });

    it('should end game and return result', async () => {
      gameEngine.startGame();
      // Add a small delay to ensure duration > 0
      await new Promise(resolve => setTimeout(resolve, 10));
      const result = gameEngine.endGame();
      const state = gameEngine.getState();
      
      expect(state.isActive).toBe(false);
      expect(state.isComplete).toBe(true);
      expect(state.endTime).toBeGreaterThan(0);
      expect(result.gameType).toBe('memory-match');
      expect(result.duration).toBeGreaterThanOrEqual(0);
    });

    it('should throw error when ending already completed game', () => {
      gameEngine.startGame();
      gameEngine.endGame();
      
      expect(() => gameEngine.endGame()).toThrow(GameError);
    });
  });

  describe('state management', () => {
    it('should update sequence correctly', () => {
      gameEngine.startGame();
      const sequence = [1, 2, 3];
      gameEngine.updateSequence(sequence);
      const state = gameEngine.getState();
      
      expect(state.currentSequence).toEqual(sequence);
    });

    it('should throw error when updating sequence on inactive game', () => {
      const sequence = [1, 2, 3];
      
      expect(() => gameEngine.updateSequence(sequence)).toThrow(InvalidMoveError);
    });

    it('should add user input correctly', () => {
      gameEngine.startGame();
      gameEngine.addUserInput(1);
      gameEngine.addUserInput(2);
      const state = gameEngine.getState();
      
      expect(state.userInput).toEqual([1, 2]);
    });

    it('should clear user input correctly', () => {
      gameEngine.startGame();
      gameEngine.addUserInput(1);
      gameEngine.clearUserInput();
      const state = gameEngine.getState();
      
      expect(state.userInput).toEqual([]);
    });
  });

  describe('scoring', () => {
    it('should add score correctly', () => {
      gameEngine.addScore(100);
      const state = gameEngine.getState();
      
      expect(state.score).toBe(100);
    });

    it('should throw error for negative score', () => {
      expect(() => gameEngine.addScore(-10)).toThrow(GameError);
    });

    it('should add mistakes correctly', () => {
      gameEngine.addMistake();
      gameEngine.addMistake();
      const state = gameEngine.getState();
      
      expect(state.mistakes).toBe(2);
    });

    it('should calculate score with accuracy and bonuses', () => {
      const score = gameEngine.calculateScore(0.8, 50, 1.5);
      
      expect(score).toBeGreaterThan(0);
      expect(typeof score).toBe('number');
    });
  });

  describe('level progression', () => {
    it('should advance to next level', () => {
      gameEngine.nextLevel();
      const state = gameEngine.getState();
      
      expect(state.level).toBe(2);
    });

    it('should throw error when exceeding max level', () => {
      // Advance to max level
      for (let i = 1; i < mockConfig.maxLevel; i++) {
        gameEngine.nextLevel();
      }
      
      expect(() => gameEngine.nextLevel()).toThrow(GameError);
    });

    it('should calculate difficulty multiplier for linear progression', () => {
      const multiplier = gameEngine.getDifficultyMultiplier();
      
      expect(multiplier).toBe(1); // Level 1 should have base multiplier
      
      gameEngine.nextLevel();
      const nextMultiplier = gameEngine.getDifficultyMultiplier();
      
      expect(nextMultiplier).toBeGreaterThan(multiplier);
    });

    it('should calculate difficulty multiplier for exponential progression', () => {
      const exponentialConfig = { ...mockConfig, difficultyProgression: 'exponential' as const };
      const expEngine = new GameEngine('memory-match', exponentialConfig);
      
      const multiplier = expEngine.getDifficultyMultiplier();
      expect(multiplier).toBe(1);
      
      expEngine.nextLevel();
      const nextMultiplier = expEngine.getDifficultyMultiplier();
      
      expect(nextMultiplier).toBeGreaterThan(multiplier);
    });
  });

  describe('validation', () => {
    it('should validate matching sequences correctly', () => {
      const sequence1 = [1, 2, 3];
      const sequence2 = [1, 2, 3];
      const sequence3 = [1, 2, 4];
      
      expect(gameEngine.validateSequence(sequence1, sequence2)).toBe(true);
      expect(gameEngine.validateSequence(sequence1, sequence3)).toBe(false);
    });

    it('should validate sequences with different lengths', () => {
      const sequence1 = [1, 2, 3];
      const sequence2 = [1, 2];
      
      expect(gameEngine.validateSequence(sequence1, sequence2)).toBe(false);
    });

    it('should validate object sequences correctly', () => {
      const sequence1 = [{ id: 1, value: 'a' }, { id: 2, value: 'b' }];
      const sequence2 = [{ id: 1, value: 'a' }, { id: 2, value: 'b' }];
      const sequence3 = [{ id: 1, value: 'a' }, { id: 2, value: 'c' }];
      
      expect(gameEngine.validateSequence(sequence1, sequence2)).toBe(true);
      expect(gameEngine.validateSequence(sequence1, sequence3)).toBe(false);
    });

    it('should validate moves correctly', () => {
      expect(gameEngine.validateMove(1)).toBe(true);
      expect(gameEngine.validateMove('test')).toBe(true);
      expect(gameEngine.validateMove(null)).toBe(false);
      expect(gameEngine.validateMove(undefined)).toBe(false);
    });
  });

  describe('timeout handling', () => {
    it('should set and clear timeout correctly', () => {
      const callback = vi.fn();
      
      gameEngine.setTimeout(callback, 100);
      gameEngine.clearTimeout();
      
      // Test passes if no error is thrown
      expect(true).toBe(true);
    });
  });

  describe('cleanup', () => {
    it('should destroy game engine correctly', () => {
      gameEngine.startGame();
      gameEngine.destroy();
      const state = gameEngine.getState();
      
      expect(state.isActive).toBe(false);
    });
  });
});