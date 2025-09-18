// Error handling types

export type ErrorType = 'game' | 'storage' | 'audio' | 'unknown';

export interface ErrorBoundaryState {
  hasError: boolean;
  errorType: ErrorType;
  errorMessage: string;
}

export class GameError extends Error {
  constructor(
    message: string,
    public type: ErrorType = 'game',
    public gameType?: string
  ) {
    super(message);
    this.name = 'GameError';
  }
}

export class InvalidMoveError extends GameError {
  constructor(message: string, gameType?: string) {
    super(message, 'game', gameType);
    this.name = 'InvalidMoveError';
  }
}

export class TimeoutError extends GameError {
  constructor(message: string, gameType?: string) {
    super(message, 'game', gameType);
    this.name = 'TimeoutError';
  }
}

export class AudioError extends GameError {
  constructor(message: string) {
    super(message, 'audio');
    this.name = 'AudioError';
  }
}

export class StorageError extends GameError {
  constructor(message: string) {
    super(message, 'storage');
    this.name = 'StorageError';
  }
}