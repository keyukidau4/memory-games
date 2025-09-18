import type { GameState, GameResult, GameType, GameConfig } from '../types';
import { GameError, InvalidMoveError } from '../types/errors';

export class GameEngine {
  private state: GameState;
  private config: GameConfig;
  private timeoutId: number | null = null;

  constructor(gameType: GameType, config: GameConfig) {
    this.config = config;
    this.state = this.initializeState(gameType);
  }

  private initializeState(gameType: GameType): GameState {
    return {
      gameType,
      level: this.config.initialLevel,
      score: 0,
      isActive: false,
      isComplete: false,
      startTime: 0,
      currentSequence: [],
      userInput: [],
      mistakes: 0
    };
  }

  // Game lifecycle methods
  startGame(): void {
    if (this.state.isActive) {
      throw new GameError('Game is already active', 'game', this.state.gameType);
    }

    this.state.isActive = true;
    this.state.isComplete = false;
    this.state.startTime = Date.now();
    this.state.score = 0;
    this.state.mistakes = 0;
    this.state.userInput = [];
  }

  pauseGame(): void {
    if (!this.state.isActive) {
      throw new GameError('Cannot pause inactive game', 'game', this.state.gameType);
    }
    
    this.state.isActive = false;
    this.clearTimeout();
  }

  resumeGame(): void {
    if (this.state.isComplete) {
      throw new GameError('Cannot resume completed game', 'game', this.state.gameType);
    }
    
    this.state.isActive = true;
  }

  endGame(): GameResult {
    if (this.state.isComplete) {
      throw new GameError('Game is already complete', 'game', this.state.gameType);
    }

    this.state.isActive = false;
    this.state.isComplete = true;
    this.state.endTime = Date.now();
    this.clearTimeout();

    return this.generateResult();
  }

  // State management methods
  getState(): Readonly<GameState> {
    return { ...this.state };
  }

  updateSequence(sequence: any[]): void {
    this.validateGameActive();
    this.state.currentSequence = [...sequence];
  }

  addUserInput(input: any): void {
    this.validateGameActive();
    this.state.userInput.push(input);
  }

  clearUserInput(): void {
    this.state.userInput = [];
  }

  // Scoring methods
  addScore(points: number): void {
    if (points < 0) {
      throw new GameError('Score points cannot be negative', 'game', this.state.gameType);
    }
    this.state.score += points;
  }

  setScore(score: number): void {
    if (score < 0) {
      throw new GameError('Score cannot be negative', 'game', this.state.gameType);
    }
    this.state.score = score;
  }

  addMistake(): void {
    this.state.mistakes++;
  }

  // Level progression
  nextLevel(): void {
    if (this.state.level >= this.config.maxLevel) {
      throw new GameError('Maximum level reached', 'game', this.state.gameType);
    }
    this.state.level++;
  }

  // Validation methods
  validateSequence(userSequence: any[], targetSequence: any[]): boolean {
    if (userSequence.length !== targetSequence.length) {
      return false;
    }

    return userSequence.every((item, index) => {
      if (typeof item === 'object' && typeof targetSequence[index] === 'object') {
        return JSON.stringify(item) === JSON.stringify(targetSequence[index]);
      }
      return item === targetSequence[index];
    });
  }

  validateMove(move: any): boolean {
    // Basic validation - can be overridden by specific game implementations
    return move !== null && move !== undefined;
  }

  // Timeout handling
  setTimeout(callback: () => void, delay: number): void {
    this.clearTimeout();
    this.timeoutId = window.setTimeout(() => {
      if (this.state.isActive) {
        callback();
      }
    }, delay);
  }

  clearTimeout(): void {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  // Score calculation
  calculateScore(accuracy: number, timeBonus: number = 0, levelMultiplier: number = 1): number {
    const baseScore = Math.floor(accuracy * 100);
    const levelBonus = this.state.level * 10 * levelMultiplier;
    const mistakePenalty = this.state.mistakes * 5;
    
    return Math.max(0, baseScore + timeBonus + levelBonus - mistakePenalty);
  }

  // Difficulty progression
  getDifficultyMultiplier(): number {
    const baseMultiplier = 1;
    const levelFactor = this.state.level - 1;
    
    if (this.config.difficultyProgression === 'exponential') {
      return baseMultiplier * Math.pow(1.2, levelFactor);
    } else {
      return baseMultiplier + (levelFactor * 0.1);
    }
  }

  // Private helper methods
  private validateGameActive(): void {
    if (!this.state.isActive) {
      throw new InvalidMoveError('Game is not active', this.state.gameType);
    }
  }

  private generateResult(): GameResult {
    const duration = this.state.endTime! - this.state.startTime;
    const totalInputs = this.state.userInput.length;
    const accuracy = totalInputs > 0 ? (totalInputs - this.state.mistakes) / totalInputs : 0;

    return {
      gameType: this.state.gameType,
      score: this.state.score,
      level: this.state.level,
      duration,
      accuracy: Math.max(0, Math.min(1, accuracy)),
      timestamp: Date.now(),
      mistakes: this.state.mistakes
    };
  }

  // Cleanup
  destroy(): void {
    this.clearTimeout();
    this.state.isActive = false;
  }
}