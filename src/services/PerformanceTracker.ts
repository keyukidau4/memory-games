import type { GameType, GameResult, GameState } from '../types'
import { StorageService } from './StorageService'

export interface PerformanceMetrics {
  startTime: number
  endTime?: number
  interactions: number
  mistakes: number
  correctAnswers: number
  totalAnswers: number
  levelReached: number
  sequenceLength?: number
  reactionTimes: number[]
  pauseTime: number
  focusLossCount: number
}

export class PerformanceTracker {
  private storageService: StorageService
  private currentMetrics: PerformanceMetrics | null = null
  private gameType: GameType | null = null
  private sessionStartTime: number = 0
  private lastInteractionTime: number = 0
  private isPaused: boolean = false
  private pauseStartTime: number = 0

  constructor() {
    this.storageService = new StorageService()
  }

  // Get tracking status
  get isTracking(): boolean {
    return this.currentMetrics !== null && this.gameType !== null
  }

  // Start tracking a new game session
  startTracking(gameType: GameType): void {
    this.gameType = gameType
    this.sessionStartTime = Date.now()
    this.lastInteractionTime = this.sessionStartTime
    this.isPaused = false
    this.pauseStartTime = 0

    this.currentMetrics = {
      startTime: this.sessionStartTime,
      interactions: 0,
      mistakes: 0,
      correctAnswers: 0,
      totalAnswers: 0,
      levelReached: 1,
      reactionTimes: [],
      pauseTime: 0,
      focusLossCount: 0
    }
  }

  // Record a user interaction
  recordInteraction(isCorrect: boolean, reactionTime?: number): void {
    if (!this.currentMetrics || this.isPaused) return

    const now = Date.now()
    this.currentMetrics.interactions++
    this.currentMetrics.totalAnswers++

    if (isCorrect) {
      this.currentMetrics.correctAnswers++
    } else {
      this.currentMetrics.mistakes++
    }

    // Record reaction time if provided
    if (reactionTime !== undefined) {
      this.currentMetrics.reactionTimes.push(reactionTime)
    } else if (this.lastInteractionTime > 0) {
      // Calculate reaction time from last interaction
      const calculatedReactionTime = now - this.lastInteractionTime
      this.currentMetrics.reactionTimes.push(calculatedReactionTime)
    }

    this.lastInteractionTime = now
  }

  // Record level progression
  recordLevelReached(level: number): void {
    if (!this.currentMetrics) return
    this.currentMetrics.levelReached = Math.max(this.currentMetrics.levelReached, level)
  }

  // Record sequence length for sequence-based games
  recordSequenceLength(length: number): void {
    if (!this.currentMetrics) return
    this.currentMetrics.sequenceLength = Math.max(this.currentMetrics.sequenceLength || 0, length)
  }

  // Record game pause
  recordPause(): void {
    if (!this.currentMetrics || this.isPaused) return
    this.isPaused = true
    this.pauseStartTime = Date.now()
  }

  // Record game resume
  recordResume(): void {
    if (!this.currentMetrics || !this.isPaused) return
    
    const pauseDuration = Date.now() - this.pauseStartTime
    this.currentMetrics.pauseTime += pauseDuration
    this.isPaused = false
    this.pauseStartTime = 0
    this.lastInteractionTime = Date.now()
  }

  // Record focus loss (when user switches tabs/windows)
  recordFocusLoss(): void {
    if (!this.currentMetrics) return
    this.currentMetrics.focusLossCount++
  }

  // End tracking and save results
  endTracking(gameState: GameState): GameResult | null {
    if (!this.currentMetrics || !this.gameType) return null

    const endTime = Date.now()
    this.currentMetrics.endTime = endTime

    // Handle any ongoing pause
    if (this.isPaused) {
      const pauseDuration = endTime - this.pauseStartTime
      this.currentMetrics.pauseTime += pauseDuration
    }

    // Calculate final metrics
    const totalDuration = endTime - this.currentMetrics.startTime
    const activeDuration = totalDuration - this.currentMetrics.pauseTime
    const accuracy = this.currentMetrics.totalAnswers > 0 
      ? this.currentMetrics.correctAnswers / this.currentMetrics.totalAnswers 
      : 0

    // Calculate score based on game performance
    const score = this.calculateScore(gameState, this.currentMetrics, accuracy)

    const gameResult: GameResult = {
      gameType: this.gameType,
      score,
      level: this.currentMetrics.levelReached,
      duration: activeDuration,
      accuracy,
      timestamp: this.currentMetrics.startTime,
      mistakes: this.currentMetrics.mistakes
    }

    // Save to storage
    try {
      this.storageService.saveGameResult(gameResult)
    } catch (error) {
      console.error('Failed to save game result:', error)
    }

    // Reset tracking state
    this.currentMetrics = null
    this.gameType = null

    return gameResult
  }

  // Calculate score based on game type and performance metrics
  private calculateScore(gameState: GameState, metrics: PerformanceMetrics, accuracy: number): number {
    if (!this.gameType) return 0

    const baseScore = 100
    const levelMultiplier = metrics.levelReached
    const accuracyBonus = accuracy * 100
    const mistakePenalty = metrics.mistakes * 10
    
    // Game-specific scoring adjustments
    let gameSpecificBonus = 0
    
    switch (this.gameType) {
      case 'memory-match':
        // Bonus for fewer interactions (more efficient matching)
        const efficiency = metrics.totalAnswers > 0 ? metrics.correctAnswers / metrics.totalAnswers : 0
        gameSpecificBonus = efficiency * 50
        break
        
      case 'sequence-memory':
      case 'color-sequence':
      case 'sound-memory':
        // Bonus for longer sequences
        gameSpecificBonus = (metrics.sequenceLength || 0) * 20
        break
        
      case 'number-recall':
      case 'word-memory':
        // Bonus for higher levels and accuracy
        gameSpecificBonus = levelMultiplier * accuracy * 25
        break
        
      case 'pattern-tap':
        // Bonus for reaction time (faster is better)
        const avgReactionTime = metrics.reactionTimes.length > 0 
          ? metrics.reactionTimes.reduce((sum, time) => sum + time, 0) / metrics.reactionTimes.length
          : 1000
        const reactionBonus = Math.max(0, (2000 - avgReactionTime) / 20) // Bonus for sub-2s reactions
        gameSpecificBonus = reactionBonus
        break
    }

    // Time bonus (faster completion gets bonus, but not too much emphasis)
    const activeDuration = (metrics.endTime || Date.now()) - metrics.startTime - metrics.pauseTime
    const timeBonus = Math.max(0, (300000 - activeDuration) / 10000) // Bonus for completing under 5 minutes

    // Focus penalty (losing focus reduces score)
    const focusPenalty = metrics.focusLossCount * 5

    const finalScore = Math.max(0, Math.round(
      baseScore + 
      (levelMultiplier * 20) + 
      accuracyBonus + 
      gameSpecificBonus + 
      timeBonus - 
      mistakePenalty - 
      focusPenalty
    ))

    return finalScore
  }

  // Get current performance metrics (for real-time display)
  getCurrentMetrics(): PerformanceMetrics | null {
    return this.currentMetrics ? { ...this.currentMetrics } : null
  }

  // Get performance statistics for a specific game type
  getGamePerformanceStats(gameType: GameType, limit?: number): {
    averageScore: number
    averageAccuracy: number
    averageLevel: number
    averageReactionTime: number
    totalGames: number
    bestScore: number
    recentTrend: 'improving' | 'declining' | 'stable'
  } {
    const results = this.storageService.getGameResults(gameType, limit)
    
    if (results.length === 0) {
      return {
        averageScore: 0,
        averageAccuracy: 0,
        averageLevel: 0,
        averageReactionTime: 0,
        totalGames: 0,
        bestScore: 0,
        recentTrend: 'stable'
      }
    }

    const averageScore = results.reduce((sum, r) => sum + r.score, 0) / results.length
    const averageAccuracy = results.reduce((sum, r) => sum + r.accuracy, 0) / results.length
    const averageLevel = results.reduce((sum, r) => sum + r.level, 0) / results.length
    const bestScore = Math.max(...results.map(r => r.score))

    // Calculate trend (compare recent half vs older half)
    let recentTrend: 'improving' | 'declining' | 'stable' = 'stable'
    if (results.length >= 6) {
      const halfPoint = Math.floor(results.length / 2)
      const recentHalf = results.slice(0, halfPoint)
      const olderHalf = results.slice(halfPoint)
      
      const recentAvg = recentHalf.reduce((sum, r) => sum + r.score, 0) / recentHalf.length
      const olderAvg = olderHalf.reduce((sum, r) => sum + r.score, 0) / olderHalf.length
      
      const improvement = (recentAvg - olderAvg) / olderAvg
      if (improvement > 0.1) recentTrend = 'improving'
      else if (improvement < -0.1) recentTrend = 'declining'
    }

    return {
      averageScore: Math.round(averageScore),
      averageAccuracy: Math.round(averageAccuracy * 100),
      averageLevel: Math.round(averageLevel * 10) / 10,
      averageReactionTime: 0, // Would need to store reaction times in GameResult
      totalGames: results.length,
      bestScore,
      recentTrend
    }
  }

  // Get overall performance statistics across all games
  getOverallPerformanceStats(): {
    totalGamesPlayed: number
    totalPlayTime: number
    averageSessionLength: number
    favoriteGame: GameType | null
    strongestGame: GameType | null
    mostImprovedGame: GameType | null
    overallTrend: 'improving' | 'declining' | 'stable'
  } {
    const allResults = this.storageService.getGameResults()
    const userStats = this.storageService.getUserStats()

    if (allResults.length === 0) {
      return {
        totalGamesPlayed: 0,
        totalPlayTime: 0,
        averageSessionLength: 0,
        favoriteGame: null,
        strongestGame: null,
        mostImprovedGame: null,
        overallTrend: 'stable'
      }
    }

    const totalPlayTime = allResults.reduce((sum, r) => sum + r.duration, 0)
    const averageSessionLength = totalPlayTime / allResults.length

    // Find favorite game (most played)
    const gameTypeCounts: Record<string, number> = {}
    allResults.forEach(result => {
      gameTypeCounts[result.gameType] = (gameTypeCounts[result.gameType] || 0) + 1
    })
    const favoriteGame = Object.entries(gameTypeCounts).reduce((a, b) => 
      gameTypeCounts[a[0]] > gameTypeCounts[b[0]] ? a : b
    )[0] as GameType

    // Find strongest game (highest average score)
    const gameTypeScores: Record<string, number[]> = {}
    allResults.forEach(result => {
      if (!gameTypeScores[result.gameType]) gameTypeScores[result.gameType] = []
      gameTypeScores[result.gameType].push(result.score)
    })
    
    let strongestGame: GameType | null = null
    let highestAverage = 0
    Object.entries(gameTypeScores).forEach(([gameType, scores]) => {
      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
      if (average > highestAverage) {
        highestAverage = average
        strongestGame = gameType as GameType
      }
    })

    // Find most improved game (biggest positive trend)
    let mostImprovedGame: GameType | null = null
    let biggestImprovement = 0
    Object.keys(gameTypeScores).forEach(gameType => {
      const stats = this.getGamePerformanceStats(gameType as GameType)
      if (stats.recentTrend === 'improving' && stats.totalGames >= 6) {
        // Calculate actual improvement percentage
        const results = this.storageService.getGameResults(gameType as GameType)
        const halfPoint = Math.floor(results.length / 2)
        const recentHalf = results.slice(0, halfPoint)
        const olderHalf = results.slice(halfPoint)
        
        const recentAvg = recentHalf.reduce((sum, r) => sum + r.score, 0) / recentHalf.length
        const olderAvg = olderHalf.reduce((sum, r) => sum + r.score, 0) / olderHalf.length
        const improvement = (recentAvg - olderAvg) / olderAvg
        
        if (improvement > biggestImprovement) {
          biggestImprovement = improvement
          mostImprovedGame = gameType as GameType
        }
      }
    })

    // Calculate overall trend
    let overallTrend: 'improving' | 'declining' | 'stable' = 'stable'
    if (allResults.length >= 10) {
      const sortedResults = [...allResults].sort((a, b) => a.timestamp - b.timestamp)
      const halfPoint = Math.floor(sortedResults.length / 2)
      const recentHalf = sortedResults.slice(halfPoint)
      const olderHalf = sortedResults.slice(0, halfPoint)
      
      const recentAvg = recentHalf.reduce((sum, r) => sum + r.score, 0) / recentHalf.length
      const olderAvg = olderHalf.reduce((sum, r) => sum + r.score, 0) / olderHalf.length
      
      const improvement = (recentAvg - olderAvg) / olderAvg
      if (improvement > 0.05) overallTrend = 'improving'
      else if (improvement < -0.05) overallTrend = 'declining'
    }

    return {
      totalGamesPlayed: allResults.length,
      totalPlayTime: Math.round(totalPlayTime / 1000), // Convert to seconds
      averageSessionLength: Math.round(averageSessionLength / 1000), // Convert to seconds
      favoriteGame,
      strongestGame,
      mostImprovedGame,
      overallTrend
    }
  }

  // Export performance data for analysis
  exportPerformanceData(): string {
    const allResults = this.storageService.getGameResults()
    const userStats = this.storageService.getUserStats()
    const overallStats = this.getOverallPerformanceStats()

    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      summary: overallStats,
      userStats,
      gameResults: allResults,
      gameTypeStats: {} as Record<GameType, any>
    }

    // Add per-game statistics
    const gameTypes: GameType[] = ['memory-match', 'sequence-memory', 'number-recall', 'word-memory', 'pattern-tap', 'sound-memory', 'color-sequence']
    gameTypes.forEach(gameType => {
      exportData.gameTypeStats[gameType] = this.getGamePerformanceStats(gameType)
    })

    return JSON.stringify(exportData, null, 2)
  }

  // Clear all performance data
  clearPerformanceData(): void {
    this.storageService.clearAllData()
    this.currentMetrics = null
    this.gameType = null
  }
}