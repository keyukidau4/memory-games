import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { PerformanceTracker } from '../services/PerformanceTracker'
import { StorageService } from '../services/StorageService'
import type { GameType, GameState, GameResult } from '../types'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

describe('Performance Tracking Integration', () => {
  let performanceTracker: PerformanceTracker
  let storageService: StorageService

  beforeEach(() => {
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(null)
    localStorageMock.setItem.mockImplementation(() => { }) // Reset to working state

    performanceTracker = new PerformanceTracker()
    storageService = new StorageService()
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('End-to-End Game Session Tracking', () => {
    it('should track a complete memory match game session', () => {
      vi.useFakeTimers()
      const gameType: GameType = 'memory-match'

      // Start tracking
      performanceTracker.startTracking(gameType)
      expect(performanceTracker.isTracking).toBe(true)

      // Simulate game interactions
      performanceTracker.recordInteraction(true, 1200) // Correct match, 1.2s reaction
      performanceTracker.recordInteraction(true, 800)  // Correct match, 0.8s reaction
      performanceTracker.recordInteraction(false, 1500) // Incorrect match, 1.5s reaction
      performanceTracker.recordInteraction(true, 900)   // Correct match, 0.9s reaction

      // Record level progression
      performanceTracker.recordLevelReached(2)

      // Simulate game state
      const gameState: GameState = {
        gameType,
        level: 2,
        score: 250,
        isActive: false,
        isComplete: true,
        startTime: Date.now() - 30000, // 30 seconds ago
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 1
      }

      // End tracking
      const result = performanceTracker.endTracking(gameState)

      expect(result).toBeTruthy()
      expect(result?.gameType).toBe(gameType)
      expect(result?.level).toBe(2)
      expect(result?.mistakes).toBe(1)
      expect(result?.accuracy).toBeCloseTo(0.75) // 3 correct out of 4 total
      expect(result?.score).toBeGreaterThan(0)
      expect(performanceTracker.isTracking).toBe(false)

      vi.useRealTimers()
    })

    it('should track sequence-based game with sequence length', () => {
      vi.useFakeTimers()
      const gameType: GameType = 'sequence-memory'

      performanceTracker.startTracking(gameType)

      // Record sequence progression
      performanceTracker.recordSequenceLength(3)
      performanceTracker.recordSequenceLength(4)
      performanceTracker.recordSequenceLength(5)

      // Record interactions
      performanceTracker.recordInteraction(true, 1000)
      performanceTracker.recordInteraction(true, 1100)
      performanceTracker.recordInteraction(false, 1300)

      const gameState: GameState = {
        gameType,
        level: 3,
        score: 180,
        isActive: false,
        isComplete: true,
        startTime: Date.now() - 45000,
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 1
      }

      const result = performanceTracker.endTracking(gameState)

      expect(result).toBeTruthy()
      expect(result?.gameType).toBe(gameType)
      // Score should include sequence length bonus
      expect(result?.score).toBeGreaterThan(180)

      vi.useRealTimers()
    })

    it('should handle pause and resume correctly', () => {
      vi.useFakeTimers()
      const gameType: GameType = 'pattern-tap'

      performanceTracker.startTracking(gameType)

      // Record some interactions
      performanceTracker.recordInteraction(true, 800)

      // Pause the game
      const pauseTime = Date.now()
      performanceTracker.recordPause()

      // Simulate pause duration
      vi.advanceTimersByTime(5000) // 5 seconds pause

      // Resume the game
      performanceTracker.recordResume()

      // Record more interactions
      performanceTracker.recordInteraction(true, 900)

      const gameState: GameState = {
        gameType,
        level: 1,
        score: 120,
        isActive: false,
        isComplete: true,
        startTime: pauseTime - 10000,
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 0
      }

      const result = performanceTracker.endTracking(gameState)

      expect(result).toBeTruthy()
      // Duration should exclude pause time
      expect(result?.duration).toBeLessThan(15000) // Less than total elapsed time

      vi.useRealTimers()
    })

    it('should track focus loss events', () => {
      vi.useFakeTimers()
      const gameType: GameType = 'word-memory'

      performanceTracker.startTracking(gameType)

      // Record focus losses
      performanceTracker.recordFocusLoss()
      performanceTracker.recordFocusLoss()

      // Record interactions
      performanceTracker.recordInteraction(true, 1000)
      performanceTracker.recordInteraction(true, 1200)

      const gameState: GameState = {
        gameType,
        level: 1,
        score: 150,
        isActive: false,
        isComplete: true,
        startTime: Date.now() - 20000,
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 0
      }

      const result = performanceTracker.endTracking(gameState)

      expect(result).toBeTruthy()
      // Score should be calculated with focus loss penalty
      expect(result?.score).toBeGreaterThan(0)

      vi.useRealTimers()
    })
  })

  describe('Performance Statistics', () => {
    beforeEach(() => {
      // Mock some existing game results
      const mockResults: GameResult[] = [
        {
          gameType: 'memory-match',
          score: 200,
          level: 2,
          duration: 30000,
          accuracy: 0.8,
          timestamp: Date.now() - 86400000, // 1 day ago
          mistakes: 2
        },
        {
          gameType: 'memory-match',
          score: 250,
          level: 3,
          duration: 25000,
          accuracy: 0.9,
          timestamp: Date.now() - 43200000, // 12 hours ago
          mistakes: 1
        },
        {
          gameType: 'sequence-memory',
          score: 180,
          level: 2,
          duration: 40000,
          accuracy: 0.75,
          timestamp: Date.now() - 21600000, // 6 hours ago
          mistakes: 3
        }
      ]

      localStorageMock.getItem.mockReturnValue(JSON.stringify({
        version: '1.0.0',
        timestamp: Date.now(),
        data: {
          userStats: {
            gamesPlayed: 3,
            bestScores: {
              'memory-match': 250,
              'sequence-memory': 180
            },
            averageScores: {
              'memory-match': 225,
              'sequence-memory': 180
            },
            totalPlayTime: 95000,
            streaks: {
              'memory-match': 2,
              'sequence-memory': 0
            },
            lastPlayed: {
              'memory-match': Date.now() - 43200000,
              'sequence-memory': Date.now() - 21600000
            }
          },
          gameResults: mockResults,
          userPreferences: {
            soundEnabled: true,
            theme: 'light',
            difficulty: 'medium'
          },
          gameConfigs: {}
        }
      }))
    })

    it('should calculate game-specific performance statistics', () => {
      const stats = performanceTracker.getGamePerformanceStats('memory-match')

      expect(stats.totalGames).toBe(2)
      expect(stats.averageScore).toBe(225)
      expect(stats.averageAccuracy).toBe(85) // (80 + 90) / 2
      expect(stats.bestScore).toBe(250)
      expect(stats.recentTrend).toBe('stable') // Need at least 6 results for trend detection
    })

    it('should calculate overall performance statistics', () => {
      const stats = performanceTracker.getOverallPerformanceStats()

      expect(stats.totalGamesPlayed).toBe(3)
      expect(stats.totalPlayTime).toBe(95) // 95 seconds
      expect(stats.favoriteGame).toBe('memory-match') // Most played
      expect(stats.strongestGame).toBe('memory-match') // Highest average score
    })

    it('should detect performance trends correctly', () => {
      // Add more results to test trend detection
      const additionalResults: GameResult[] = [
        {
          gameType: 'memory-match',
          score: 300,
          level: 3,
          duration: 20000,
          accuracy: 0.95,
          timestamp: Date.now() - 3600000, // 1 hour ago
          mistakes: 0
        },
        {
          gameType: 'memory-match',
          score: 320,
          level: 4,
          duration: 18000,
          accuracy: 1.0,
          timestamp: Date.now() - 1800000, // 30 minutes ago
          mistakes: 0
        }
      ]

      // Update mock data
      localStorageMock.getItem.mockReturnValue(JSON.stringify({
        version: '1.0.0',
        timestamp: Date.now(),
        data: {
          userStats: {
            gamesPlayed: 5,
            bestScores: { 'memory-match': 320 },
            averageScores: { 'memory-match': 270 },
            totalPlayTime: 133000,
            streaks: { 'memory-match': 4 },
            lastPlayed: { 'memory-match': Date.now() - 1800000 }
          },
          gameResults: [
            ...additionalResults,
            {
              gameType: 'memory-match',
              score: 200,
              level: 2,
              duration: 30000,
              accuracy: 0.8,
              timestamp: Date.now() - 86400000,
              mistakes: 2
            },
            {
              gameType: 'memory-match',
              score: 250,
              level: 3,
              duration: 25000,
              accuracy: 0.9,
              timestamp: Date.now() - 43200000,
              mistakes: 1
            }
          ],
          userPreferences: {
            soundEnabled: true,
            theme: 'light',
            difficulty: 'medium'
          },
          gameConfigs: {}
        }
      }))

      const stats = performanceTracker.getGamePerformanceStats('memory-match')
      expect(stats.recentTrend).toBe('improving')
    })
  })

  describe('Data Export and Management', () => {
    it('should export performance data correctly', () => {
      const exportData = performanceTracker.exportPerformanceData()
      const parsed = JSON.parse(exportData)

      expect(parsed).toHaveProperty('exportDate')
      expect(parsed).toHaveProperty('version')
      expect(parsed).toHaveProperty('summary')
      expect(parsed).toHaveProperty('userStats')
      expect(parsed).toHaveProperty('gameResults')
      expect(parsed).toHaveProperty('gameTypeStats')

      // Check that all game types are included
      const gameTypes: GameType[] = ['memory-match', 'sequence-memory', 'number-recall', 'word-memory', 'pattern-tap', 'sound-memory', 'color-sequence']
      gameTypes.forEach(gameType => {
        expect(parsed.gameTypeStats).toHaveProperty(gameType)
      })
    })

    it('should clear performance data correctly', () => {
      performanceTracker.clearPerformanceData()

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('memory-games-data')
      expect(performanceTracker.isTracking).toBe(false)
    })
  })

  describe('Error Handling', () => {
    it('should handle storage errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded')
      })

      performanceTracker.startTracking('memory-match')

      const gameState: GameState = {
        gameType: 'memory-match',
        level: 1,
        score: 100,
        isActive: false,
        isComplete: true,
        startTime: Date.now() - 10000,
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 0
      }

      // Should not throw error even if storage fails
      expect(() => {
        const result = performanceTracker.endTracking(gameState)
        expect(result).toBeTruthy() // Should still return result
      }).not.toThrow()
    })

    it('should handle invalid tracking state', () => {
      // Try to end tracking without starting
      const gameState: GameState = {
        gameType: 'memory-match',
        level: 1,
        score: 100,
        isActive: false,
        isComplete: true,
        startTime: Date.now() - 10000,
        endTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 0
      }

      const result = performanceTracker.endTracking(gameState)
      expect(result).toBeNull()
    })

    it('should handle interactions when not tracking', () => {
      // Should not throw errors when recording interactions without active tracking
      expect(() => {
        performanceTracker.recordInteraction(true, 1000)
        performanceTracker.recordLevelReached(2)
        performanceTracker.recordSequenceLength(5)
        performanceTracker.recordPause()
        performanceTracker.recordResume()
        performanceTracker.recordFocusLoss()
      }).not.toThrow()
    })
  })

  describe('Score Calculation', () => {
    it('should calculate scores differently for different game types', () => {
      const gameTypes: GameType[] = ['memory-match', 'sequence-memory', 'pattern-tap']
      const results: GameResult[] = []

      gameTypes.forEach(gameType => {
        performanceTracker.startTracking(gameType)

        // Same performance metrics for all games
        performanceTracker.recordInteraction(true, 1000)
        performanceTracker.recordInteraction(true, 1000)
        performanceTracker.recordLevelReached(2)

        if (gameType === 'sequence-memory') {
          performanceTracker.recordSequenceLength(5)
        }

        const gameState: GameState = {
          gameType,
          level: 2,
          score: 100, // Base score
          isActive: false,
          isComplete: true,
          startTime: Date.now() - 30000,
          endTime: Date.now(),
          currentSequence: [],
          userInput: [],
          mistakes: 0
        }

        const result = performanceTracker.endTracking(gameState)
        if (result) {
          results.push(result)
        }
      })

      expect(results).toHaveLength(3)

      // Scores should be different due to game-specific bonuses
      const scores = results.map(r => r.score)
      expect(new Set(scores).size).toBeGreaterThan(1) // At least some scores should be different
    })
  })
})