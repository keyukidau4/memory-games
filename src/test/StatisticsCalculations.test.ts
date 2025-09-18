import { describe, it, expect, beforeEach } from 'vitest'
import type { GameResult, UserStats, GameType } from '../types'

// Mock data for testing
const createMockGameResult = (overrides: Partial<GameResult> = {}): GameResult => ({
  gameType: 'memory-match',
  score: 100,
  level: 5,
  duration: 30000, // 30 seconds
  accuracy: 0.8,
  timestamp: Date.now(),
  mistakes: 2,
  ...overrides
})

const createMockUserStats = (): UserStats => ({
  gamesPlayed: 0,
  bestScores: {} as Record<GameType, number>,
  averageScores: {} as Record<GameType, number>,
  totalPlayTime: 0,
  streaks: {} as Record<GameType, number>,
  lastPlayed: {} as Record<GameType, number>
})

// Helper functions that would be used in the statistics components
class StatisticsCalculator {
  static calculateSummaryStats(results: GameResult[]) {
    if (results.length === 0) {
      return {
        totalGames: 0,
        averageScore: 0,
        averageAccuracy: 0,
        totalPlayTime: 0,
        bestScore: 0,
        improvementRate: 0
      }
    }

    const totalGames = results.length
    const averageScore = results.reduce((sum, r) => sum + r.score, 0) / totalGames
    const averageAccuracy = results.reduce((sum, r) => sum + r.accuracy, 0) / totalGames
    const totalPlayTime = results.reduce((sum, r) => sum + r.duration, 0)
    const bestScore = Math.max(...results.map(r => r.score))

    // Calculate improvement rate (comparing first half vs second half of results)
    let improvementRate = 0
    if (totalGames >= 4) {
      const halfPoint = Math.floor(totalGames / 2)
      const firstHalf = results.slice(-halfPoint)
      const secondHalf = results.slice(0, halfPoint)
      
      const firstHalfAvg = firstHalf.reduce((sum, r) => sum + r.score, 0) / firstHalf.length
      const secondHalfAvg = secondHalf.reduce((sum, r) => sum + r.score, 0) / secondHalf.length
      
      improvementRate = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100
    }

    return {
      totalGames,
      averageScore: Math.round(averageScore),
      averageAccuracy: Math.round(averageAccuracy * 100),
      totalPlayTime: Math.round(totalPlayTime / 1000), // Convert to seconds
      bestScore,
      improvementRate: Math.round(improvementRate)
    }
  }

  static calculateGameStats(results: GameResult[], userStats: UserStats, gameType: GameType) {
    if (results.length === 0) {
      return {
        gamesPlayed: 0,
        bestScore: 0,
        averageScore: 0,
        averageAccuracy: 0,
        averageLevel: 0,
        totalPlayTime: 0,
        currentStreak: 0,
        lastPlayed: null,
        recentTrend: 'neutral' as 'improving' | 'declining' | 'neutral',
        consistencyScore: 0
      }
    }

    const gamesPlayed = results.length
    const bestScore = userStats.bestScores[gameType] || 0
    const averageScore = userStats.averageScores[gameType] || 0
    const averageAccuracy = results.reduce((sum, r) => sum + r.accuracy, 0) / gamesPlayed
    const averageLevel = results.reduce((sum, r) => sum + r.level, 0) / gamesPlayed
    const totalPlayTime = results.reduce((sum, r) => sum + r.duration, 0)
    const currentStreak = userStats.streaks[gameType] || 0
    const lastPlayed = userStats.lastPlayed[gameType] || null

    // Calculate recent trend (last 5 games vs previous 5 games)
    let recentTrend: 'improving' | 'declining' | 'neutral' = 'neutral'
    if (gamesPlayed >= 6) {
      const recent5 = results.slice(0, 5)
      const previous5 = results.slice(5, 10)
      
      const recentAvg = recent5.reduce((sum, r) => sum + r.score, 0) / recent5.length
      const previousAvg = previous5.reduce((sum, r) => sum + r.score, 0) / previous5.length
      
      const improvement = (recentAvg - previousAvg) / previousAvg
      if (improvement > 0.1) recentTrend = 'improving'
      else if (improvement < -0.1) recentTrend = 'declining'
    }

    // Calculate consistency score (lower standard deviation = higher consistency)
    const scores = results.map(r => r.score)
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length
    const stdDev = Math.sqrt(variance)
    const consistencyScore = Math.max(0, 100 - (stdDev / mean) * 100)

    return {
      gamesPlayed,
      bestScore,
      averageScore: Math.round(averageScore),
      averageAccuracy: Math.round(averageAccuracy * 100),
      averageLevel: Math.round(averageLevel * 10) / 10,
      totalPlayTime: Math.round(totalPlayTime / 1000),
      currentStreak,
      lastPlayed,
      recentTrend,
      consistencyScore: Math.round(consistencyScore)
    }
  }

  static calculateTrendData(results: GameResult[]) {
    if (results.length < 3) {
      return {
        overallTrend: 'stable' as const,
        trendStrength: 0,
        consistencyScore: 0,
        learningRate: 0,
        plateauDetection: false
      }
    }

    // Sort results by timestamp (oldest first)
    const sortedResults = [...results].sort((a, b) => a.timestamp - b.timestamp)
    
    // Calculate overall trend using linear regression
    const scores = sortedResults.map(r => r.score)
    const n = scores.length
    const xValues = Array.from({ length: n }, (_, i) => i)
    
    const sumX = xValues.reduce((sum, x) => sum + x, 0)
    const sumY = scores.reduce((sum, y) => sum + y, 0)
    const sumXY = xValues.reduce((sum, x, i) => sum + x * scores[i], 0)
    const sumXX = xValues.reduce((sum, x) => sum + x * x, 0)
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n
    
    // Determine trend direction and strength
    const avgScore = sumY / n
    const trendStrength = Math.abs(slope) / avgScore * 100
    const overallTrend = slope > 0.1 ? 'improving' : slope < -0.1 ? 'declining' : 'stable'
    
    // Calculate consistency score (inverse of coefficient of variation)
    const mean = avgScore
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / n
    const stdDev = Math.sqrt(variance)
    const coefficientOfVariation = stdDev / mean
    const consistencyScore = Math.max(0, 100 - coefficientOfVariation * 100)
    
    // Calculate learning rate (games needed to improve by 10%)
    const learningRate = slope > 0 ? Math.ceil((avgScore * 0.1) / slope) : 0
    
    // Detect plateau (last 5 games have similar scores)
    const last5Scores = scores.slice(-5)
    const last5Mean = last5Scores.reduce((sum, s) => sum + s, 0) / last5Scores.length
    const last5Variance = last5Scores.reduce((sum, s) => sum + Math.pow(s - last5Mean, 2), 0) / last5Scores.length
    const plateauDetection = last5Variance < (variance * 0.5) && last5Scores.length >= 5

    return {
      overallTrend,
      trendStrength: Math.min(100, trendStrength),
      consistencyScore,
      learningRate,
      plateauDetection,
      slope,
      intercept
    }
  }
}

describe('Statistics Calculations', () => {
  describe('Summary Statistics', () => {
    it('should return zero values for empty results', () => {
      const stats = StatisticsCalculator.calculateSummaryStats([])
      
      expect(stats.totalGames).toBe(0)
      expect(stats.averageScore).toBe(0)
      expect(stats.averageAccuracy).toBe(0)
      expect(stats.totalPlayTime).toBe(0)
      expect(stats.bestScore).toBe(0)
      expect(stats.improvementRate).toBe(0)
    })

    it('should calculate correct summary statistics for single game', () => {
      const results = [createMockGameResult({ score: 150, accuracy: 0.9, duration: 45000 })]
      const stats = StatisticsCalculator.calculateSummaryStats(results)
      
      expect(stats.totalGames).toBe(1)
      expect(stats.averageScore).toBe(150)
      expect(stats.averageAccuracy).toBe(90)
      expect(stats.totalPlayTime).toBe(45)
      expect(stats.bestScore).toBe(150)
      expect(stats.improvementRate).toBe(0)
    })

    it('should calculate correct summary statistics for multiple games', () => {
      const results = [
        createMockGameResult({ score: 100, accuracy: 0.8, duration: 30000 }),
        createMockGameResult({ score: 150, accuracy: 0.9, duration: 45000 }),
        createMockGameResult({ score: 200, accuracy: 0.95, duration: 60000 })
      ]
      const stats = StatisticsCalculator.calculateSummaryStats(results)
      
      expect(stats.totalGames).toBe(3)
      expect(stats.averageScore).toBe(150) // (100 + 150 + 200) / 3
      expect(stats.averageAccuracy).toBe(88) // (80 + 90 + 95) / 3 = 88.33 rounded
      expect(stats.totalPlayTime).toBe(135) // (30 + 45 + 60) seconds
      expect(stats.bestScore).toBe(200)
    })

    it('should calculate improvement rate correctly', () => {
      // Create 6 games with clear improvement pattern
      const results = [
        // Recent games (better scores)
        createMockGameResult({ score: 180, timestamp: Date.now() - 1000 }),
        createMockGameResult({ score: 170, timestamp: Date.now() - 2000 }),
        createMockGameResult({ score: 160, timestamp: Date.now() - 3000 }),
        // Older games (worse scores)
        createMockGameResult({ score: 120, timestamp: Date.now() - 4000 }),
        createMockGameResult({ score: 110, timestamp: Date.now() - 5000 }),
        createMockGameResult({ score: 100, timestamp: Date.now() - 6000 })
      ]
      
      const stats = StatisticsCalculator.calculateSummaryStats(results)
      expect(stats.improvementRate).toBeGreaterThan(0) // Should show improvement
    })
  })

  describe('Game Statistics', () => {
    let mockUserStats: UserStats

    beforeEach(() => {
      mockUserStats = createMockUserStats()
      mockUserStats.bestScores['memory-match'] = 250
      mockUserStats.averageScores['memory-match'] = 150
      mockUserStats.streaks['memory-match'] = 3
      mockUserStats.lastPlayed['memory-match'] = Date.now() - 86400000 // 1 day ago
    })

    it('should return zero values for empty results', () => {
      const stats = StatisticsCalculator.calculateGameStats([], mockUserStats, 'memory-match')
      
      expect(stats.gamesPlayed).toBe(0)
      expect(stats.bestScore).toBe(0)
      expect(stats.averageScore).toBe(0)
      expect(stats.recentTrend).toBe('neutral')
      expect(stats.consistencyScore).toBe(0)
    })

    it('should calculate correct game statistics', () => {
      const results = [
        createMockGameResult({ score: 100, accuracy: 0.8, level: 4, duration: 30000 }),
        createMockGameResult({ score: 150, accuracy: 0.9, level: 5, duration: 45000 }),
        createMockGameResult({ score: 200, accuracy: 0.95, level: 6, duration: 60000 })
      ]
      
      const stats = StatisticsCalculator.calculateGameStats(results, mockUserStats, 'memory-match')
      
      expect(stats.gamesPlayed).toBe(3)
      expect(stats.bestScore).toBe(250) // From userStats
      expect(stats.averageScore).toBe(150) // From userStats
      expect(stats.averageAccuracy).toBe(88) // (80 + 90 + 95) / 3
      expect(stats.averageLevel).toBe(5) // (4 + 5 + 6) / 3
      expect(stats.totalPlayTime).toBe(135) // (30 + 45 + 60) seconds
      expect(stats.currentStreak).toBe(3) // From userStats
    })

    it('should detect improving trend', () => {
      const results = [
        // Recent games (better scores) - note: slice(0, 5) gets first 5
        createMockGameResult({ score: 200, timestamp: Date.now() - 1000 }),
        createMockGameResult({ score: 190, timestamp: Date.now() - 2000 }),
        createMockGameResult({ score: 180, timestamp: Date.now() - 3000 }),
        createMockGameResult({ score: 170, timestamp: Date.now() - 4000 }),
        createMockGameResult({ score: 160, timestamp: Date.now() - 5000 }),
        // Previous games (worse scores) - slice(5, 10) gets next 5
        createMockGameResult({ score: 120, timestamp: Date.now() - 6000 }),
        createMockGameResult({ score: 110, timestamp: Date.now() - 7000 }),
        createMockGameResult({ score: 100, timestamp: Date.now() - 8000 }),
        createMockGameResult({ score: 90, timestamp: Date.now() - 9000 }),
        createMockGameResult({ score: 80, timestamp: Date.now() - 10000 })
      ]
      
      const stats = StatisticsCalculator.calculateGameStats(results, mockUserStats, 'memory-match')
      expect(stats.recentTrend).toBe('improving')
    })

    it('should detect declining trend', () => {
      const results = [
        // Recent games (worse scores)
        createMockGameResult({ score: 80, timestamp: Date.now() - 1000 }),
        createMockGameResult({ score: 90, timestamp: Date.now() - 2000 }),
        createMockGameResult({ score: 100, timestamp: Date.now() - 3000 }),
        createMockGameResult({ score: 110, timestamp: Date.now() - 4000 }),
        createMockGameResult({ score: 120, timestamp: Date.now() - 5000 }),
        // Previous games (better scores)
        createMockGameResult({ score: 180, timestamp: Date.now() - 6000 }),
        createMockGameResult({ score: 170, timestamp: Date.now() - 7000 }),
        createMockGameResult({ score: 160, timestamp: Date.now() - 8000 }),
        createMockGameResult({ score: 150, timestamp: Date.now() - 9000 }),
        createMockGameResult({ score: 140, timestamp: Date.now() - 10000 })
      ]
      
      const stats = StatisticsCalculator.calculateGameStats(results, mockUserStats, 'memory-match')
      expect(stats.recentTrend).toBe('declining')
    })

    it('should calculate consistency score correctly', () => {
      // High consistency (low variance)
      const consistentResults = [
        createMockGameResult({ score: 148 }),
        createMockGameResult({ score: 150 }),
        createMockGameResult({ score: 152 }),
        createMockGameResult({ score: 149 }),
        createMockGameResult({ score: 151 })
      ]
      
      const consistentStats = StatisticsCalculator.calculateGameStats(consistentResults, mockUserStats, 'memory-match')
      
      // Low consistency (high variance)
      const inconsistentResults = [
        createMockGameResult({ score: 50 }),
        createMockGameResult({ score: 250 }),
        createMockGameResult({ score: 100 }),
        createMockGameResult({ score: 200 }),
        createMockGameResult({ score: 150 })
      ]
      
      const inconsistentStats = StatisticsCalculator.calculateGameStats(inconsistentResults, mockUserStats, 'memory-match')
      
      expect(consistentStats.consistencyScore).toBeGreaterThan(inconsistentStats.consistencyScore)
    })
  })

  describe('Trend Analysis', () => {
    it('should return stable trend for insufficient data', () => {
      const results = [
        createMockGameResult({ score: 100 }),
        createMockGameResult({ score: 110 })
      ]
      
      const trend = StatisticsCalculator.calculateTrendData(results)
      
      expect(trend.overallTrend).toBe('stable')
      expect(trend.trendStrength).toBe(0)
      expect(trend.learningRate).toBe(0)
      expect(trend.plateauDetection).toBe(false)
    })

    it('should detect improving trend with linear regression', () => {
      const results = Array.from({ length: 10 }, (_, i) => 
        createMockGameResult({ 
          score: 100 + i * 10, // Scores: 100, 110, 120, ..., 190
          timestamp: Date.now() - (9 - i) * 1000 // Oldest to newest
        })
      )
      
      const trend = StatisticsCalculator.calculateTrendData(results)
      
      expect(trend.overallTrend).toBe('improving')
      expect(trend.trendStrength).toBeGreaterThan(0)
      expect(trend.learningRate).toBeGreaterThan(0)
    })

    it('should detect declining trend', () => {
      const results = Array.from({ length: 10 }, (_, i) => 
        createMockGameResult({ 
          score: 200 - i * 10, // Scores: 200, 190, 180, ..., 110
          timestamp: Date.now() - (9 - i) * 1000 // Oldest to newest
        })
      )
      
      const trend = StatisticsCalculator.calculateTrendData(results)
      
      expect(trend.overallTrend).toBe('declining')
      expect(trend.trendStrength).toBeGreaterThan(0)
      expect(trend.learningRate).toBe(0) // No learning rate for declining trend
    })

    it('should detect plateau', () => {
      const results = [
        // First 5 games with variation
        createMockGameResult({ score: 100, timestamp: Date.now() - 10000 }),
        createMockGameResult({ score: 120, timestamp: Date.now() - 9000 }),
        createMockGameResult({ score: 80, timestamp: Date.now() - 8000 }),
        createMockGameResult({ score: 110, timestamp: Date.now() - 7000 }),
        createMockGameResult({ score: 90, timestamp: Date.now() - 6000 }),
        // Last 5 games with little variation (plateau)
        createMockGameResult({ score: 150, timestamp: Date.now() - 5000 }),
        createMockGameResult({ score: 151, timestamp: Date.now() - 4000 }),
        createMockGameResult({ score: 149, timestamp: Date.now() - 3000 }),
        createMockGameResult({ score: 150, timestamp: Date.now() - 2000 }),
        createMockGameResult({ score: 152, timestamp: Date.now() - 1000 })
      ]
      
      const trend = StatisticsCalculator.calculateTrendData(results)
      
      expect(trend.plateauDetection).toBe(true)
    })

    it('should calculate consistency score', () => {
      const consistentResults = Array.from({ length: 5 }, (_, i) => 
        createMockGameResult({ 
          score: 150 + (i % 2 === 0 ? 1 : -1), // Scores: 151, 149, 151, 149, 151
          timestamp: Date.now() - (4 - i) * 1000
        })
      )
      
      const inconsistentResults = Array.from({ length: 5 }, (_, i) => 
        createMockGameResult({ 
          score: 100 + i * 50, // Scores: 100, 150, 200, 250, 300
          timestamp: Date.now() - (4 - i) * 1000
        })
      )
      
      const consistentTrend = StatisticsCalculator.calculateTrendData(consistentResults)
      const inconsistentTrend = StatisticsCalculator.calculateTrendData(inconsistentResults)
      
      expect(consistentTrend.consistencyScore).toBeGreaterThan(inconsistentTrend.consistencyScore)
    })
  })

  describe('Edge Cases', () => {
    it('should handle single game result', () => {
      const results = [createMockGameResult({ score: 100 })]
      const userStats = createMockUserStats()
      
      const summaryStats = StatisticsCalculator.calculateSummaryStats(results)
      const gameStats = StatisticsCalculator.calculateGameStats(results, userStats, 'memory-match')
      
      expect(summaryStats.totalGames).toBe(1)
      expect(summaryStats.improvementRate).toBe(0)
      expect(gameStats.recentTrend).toBe('neutral')
    })

    it('should handle zero scores', () => {
      const results = [
        createMockGameResult({ score: 0 }),
        createMockGameResult({ score: 0 }),
        createMockGameResult({ score: 0 })
      ]
      
      const stats = StatisticsCalculator.calculateSummaryStats(results)
      
      expect(stats.averageScore).toBe(0)
      expect(stats.bestScore).toBe(0)
      expect(stats.improvementRate).toBe(0)
    })

    it('should handle very large numbers', () => {
      const results = [
        createMockGameResult({ score: 999999, duration: 3600000 }), // 1 hour
        createMockGameResult({ score: 1000000, duration: 3600000 })
      ]
      
      const stats = StatisticsCalculator.calculateSummaryStats(results)
      
      expect(stats.averageScore).toBe(1000000) // (999999 + 1000000) / 2 = 999999.5, rounded to 1000000
      expect(stats.totalPlayTime).toBe(7200) // 2 hours in seconds
    })

    it('should handle identical scores for consistency calculation', () => {
      const results = Array.from({ length: 5 }, () => 
        createMockGameResult({ score: 150 })
      )
      const userStats = createMockUserStats()
      
      const stats = StatisticsCalculator.calculateGameStats(results, userStats, 'memory-match')
      
      expect(stats.consistencyScore).toBe(100) // Perfect consistency
    })
  })
})