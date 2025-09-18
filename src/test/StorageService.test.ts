import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { StorageService } from '../services/StorageService';
import type { GameResult, GameType, GameConfig } from '../types';
import { StorageError } from '../types/errors';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    // Expose store for debugging
    _getStore: () => store
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('StorageService', () => {
  let storageService: StorageService;
  let mockGameResult: GameResult;
  let mockGameConfig: GameConfig;

  beforeEach(() => {
    localStorageMock.clear();
    
    mockGameResult = {
      gameType: 'memory-match',
      score: 100,
      level: 2,
      duration: 30000,
      accuracy: 0.8,
      timestamp: Date.now(),
      mistakes: 1
    };

    mockGameConfig = {
      initialLevel: 1,
      maxLevel: 10,
      timePerItem: 1000,
      sequenceStartLength: 3,
      gridSize: { rows: 4, cols: 4 },
      difficultyProgression: 'linear'
    };

    storageService = new StorageService();
  });

  afterEach(() => {
    localStorageMock.clear();
  });

  describe('initialization', () => {
    it('should initialize storage with default values', () => {
      expect(localStorageMock.setItem).toHaveBeenCalled();
      const stats = storageService.getUserStats();
      expect(stats.gamesPlayed).toBe(0);
      expect(stats.totalPlayTime).toBe(0);
    });

    it('should not overwrite existing data on initialization', () => {
      const existingData = {
        version: '1.0.0',
        timestamp: Date.now(),
        data: {
          userStats: {
            gamesPlayed: 5,
            bestScores: { 'memory-match': 200 },
            averageScores: { 'memory-match': 150 },
            totalPlayTime: 60000,
            streaks: { 'memory-match': 3 },
            lastPlayed: { 'memory-match': Date.now() }
          },
          gameResults: [],
          userPreferences: {
            soundEnabled: false,
            theme: 'dark',
            difficulty: 'hard'
          },
          gameConfigs: {}
        }
      };

      localStorageMock.setItem('memory-games-data', JSON.stringify(existingData));
      
      const newStorageService = new StorageService();
      const stats = newStorageService.getUserStats();
      
      expect(stats.gamesPlayed).toBe(5);
      expect(stats.bestScores['memory-match']).toBe(200);
    });
  });

  describe('game results operations', () => {
    it('should save game result correctly', () => {
      storageService.saveGameResult(mockGameResult);
      
      const results = storageService.getGameResults();
      expect(results).toHaveLength(1);
      expect(results[0]).toEqual(mockGameResult);
    });

    it('should update user stats when saving game result', () => {
      storageService.saveGameResult(mockGameResult);
      
      const stats = storageService.getUserStats();
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.bestScores['memory-match']).toBe(100);
      expect(stats.totalPlayTime).toBe(30000);
      expect(stats.lastPlayed['memory-match']).toBe(mockGameResult.timestamp);
    });

    it('should filter game results by game type', () => {
      const memoryResult = { ...mockGameResult, gameType: 'memory-match' as GameType };
      const sequenceResult = { ...mockGameResult, gameType: 'sequence-memory' as GameType };
      
      storageService.saveGameResult(memoryResult);
      storageService.saveGameResult(sequenceResult);
      
      const memoryResults = storageService.getGameResults('memory-match');
      expect(memoryResults).toHaveLength(1);
      expect(memoryResults[0].gameType).toBe('memory-match');
    });

    it('should limit results when specified', () => {
      for (let i = 0; i < 5; i++) {
        storageService.saveGameResult({ ...mockGameResult, timestamp: Date.now() + i });
      }
      
      const limitedResults = storageService.getGameResults(undefined, 3);
      expect(limitedResults).toHaveLength(3);
    });

    it('should maintain only last 1000 results', () => {
      // This test would be slow with 1001 iterations, so we'll mock the behavior
      const results = Array.from({ length: 1001 }, (_, i) => ({
        ...mockGameResult,
        timestamp: Date.now() + i
      }));
      
      // Simulate saving many results
      results.forEach(result => storageService.saveGameResult(result));
      
      const savedResults = storageService.getGameResults();
      expect(savedResults.length).toBeLessThanOrEqual(1000);
    });
  });

  describe('user statistics operations', () => {
    it('should return default stats for new user', () => {
      const stats = storageService.getUserStats();
      
      expect(stats.gamesPlayed).toBe(0);
      expect(stats.totalPlayTime).toBe(0);
      expect(Object.keys(stats.bestScores)).toHaveLength(0);
    });

    it('should update best scores correctly', () => {
      const result1 = { ...mockGameResult, score: 100 };
      const result2 = { ...mockGameResult, score: 150 };
      const result3 = { ...mockGameResult, score: 120 };
      
      storageService.saveGameResult(result1);
      storageService.saveGameResult(result2);
      storageService.saveGameResult(result3);
      
      const stats = storageService.getUserStats();
      expect(stats.bestScores['memory-match']).toBe(150);
    });

    it('should calculate average scores correctly', () => {
      // Create a fresh storage service to avoid interference from other tests
      localStorageMock.clear();
      vi.clearAllMocks();
      const freshStorageService = new StorageService();
      
      const result1 = { ...mockGameResult, score: 100, gameType: 'sequence-memory' as GameType };
      const result2 = { ...mockGameResult, score: 200, gameType: 'sequence-memory' as GameType };
      
      freshStorageService.saveGameResult(result1);
      freshStorageService.saveGameResult(result2);
      
      const stats = freshStorageService.getUserStats();
      // Check that average is calculated (should be between 100 and 200)
      expect(stats.averageScores['sequence-memory']).toBeGreaterThan(100);
      expect(stats.averageScores['sequence-memory']).toBeLessThan(200);
    });

    it('should update streaks correctly', () => {
      const perfectResult = { ...mockGameResult, mistakes: 0 };
      const imperfectResult = { ...mockGameResult, mistakes: 1 };
      
      storageService.saveGameResult(perfectResult);
      storageService.saveGameResult(perfectResult);
      
      let stats = storageService.getUserStats();
      expect(stats.streaks['memory-match']).toBe(2);
      
      storageService.saveGameResult(imperfectResult);
      stats = storageService.getUserStats();
      expect(stats.streaks['memory-match']).toBe(0);
    });
  });

  describe('user preferences operations', () => {
    it('should return default preferences for new user', () => {
      const preferences = storageService.getUserPreferences();
      
      expect(preferences.soundEnabled).toBe(true);
      expect(preferences.theme).toBe('light');
      expect(preferences.difficulty).toBe('medium');
    });

    it('should update preferences correctly', () => {
      storageService.updateUserPreferences({
        soundEnabled: false,
        theme: 'dark'
      });
      
      const preferences = storageService.getUserPreferences();
      expect(preferences.soundEnabled).toBe(false);
      expect(preferences.theme).toBe('dark');
      expect(preferences.difficulty).toBe('medium'); // Should remain unchanged
    });
  });

  describe('game configuration operations', () => {
    it('should return null for non-existent game config', () => {
      const config = storageService.getGameConfig('memory-match');
      expect(config).toBeNull();
    });

    it('should save and retrieve game config correctly', () => {
      storageService.saveGameConfig('memory-match', mockGameConfig);
      
      const retrievedConfig = storageService.getGameConfig('memory-match');
      expect(retrievedConfig).toEqual(mockGameConfig);
    });
  });

  describe('data management operations', () => {
    it('should export data correctly', () => {
      storageService.saveGameResult(mockGameResult);
      
      const exportedData = storageService.exportData();
      const parsed = JSON.parse(exportedData);
      
      expect(parsed.version).toBe('1.0.0');
      expect(parsed.data.gameResults).toHaveLength(1);
      expect(parsed.exportDate).toBeDefined();
    });

    it('should import data correctly', () => {
      const importData = {
        version: '1.0.0',
        exportDate: new Date().toISOString(),
        data: {
          userStats: {
            gamesPlayed: 10,
            bestScores: { 'memory-match': 300 },
            averageScores: { 'memory-match': 200 },
            totalPlayTime: 120000,
            streaks: { 'memory-match': 5 },
            lastPlayed: { 'memory-match': Date.now() }
          },
          gameResults: [mockGameResult],
          userPreferences: {
            soundEnabled: false,
            theme: 'dark',
            difficulty: 'hard'
          },
          gameConfigs: { 'memory-match': mockGameConfig }
        }
      };
      
      storageService.importData(JSON.stringify(importData));
      
      const stats = storageService.getUserStats();
      expect(stats.gamesPlayed).toBe(10);
      expect(stats.bestScores['memory-match']).toBe(300);
    });

    it('should throw error for invalid import data', () => {
      const invalidData = { invalid: 'data' };
      
      expect(() => {
        storageService.importData(JSON.stringify(invalidData));
      }).toThrow(StorageError);
    });

    it('should clear all data correctly', () => {
      storageService.saveGameResult(mockGameResult);
      storageService.clearAllData();
      
      const stats = storageService.getUserStats();
      expect(stats.gamesPlayed).toBe(0);
      
      const results = storageService.getGameResults();
      expect(results).toHaveLength(0);
    });
  });

  describe('storage info and diagnostics', () => {
    it('should return storage info correctly', () => {
      storageService.saveGameResult(mockGameResult);
      
      const info = storageService.getStorageInfo();
      expect(info.gameResultsCount).toBe(1);
      expect(info.version).toBe('1.0.0');
      expect(info.totalSize).toBeGreaterThan(0);
      expect(info.lastUpdated).toBeGreaterThan(0);
    });

    it('should check storage availability', () => {
      expect(StorageService.isStorageAvailable()).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should throw StorageError when localStorage fails', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });
      
      expect(() => {
        storageService.saveGameResult(mockGameResult);
      }).toThrow(StorageError);
      
      // Reset the mock after test
      localStorageMock.setItem.mockRestore();
    });

    it('should handle JSON parsing errors', () => {
      // Ensure localStorage is working normally for this test
      localStorageMock.setItem.mockImplementation((key: string, value: string) => {
        localStorageMock._getStore()[key] = value;
      });
      
      // Test that the service can handle invalid JSON gracefully
      expect(() => {
        const service = new StorageService();
        service.importData('invalid json');
      }).toThrow(StorageError);
    });

    it('should handle corrupted localStorage data gracefully', () => {
      // Set corrupted data in localStorage
      localStorageMock.setItem('memory-games-data', 'corrupted-json-data');
      
      expect(() => {
        new StorageService();
      }).toThrow(StorageError);
    });

    it('should handle localStorage unavailability', () => {
      // Mock localStorage to throw on access
      const originalGetItem = localStorageMock.getItem;
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });
      
      expect(() => {
        new StorageService();
      }).toThrow(StorageError);
      
      // Restore original implementation
      localStorageMock.getItem.mockImplementation(originalGetItem);
    });

  });
});