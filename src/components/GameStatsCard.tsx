import React, { useMemo } from 'react'
import type { GameType, GameResult, UserStats } from '../types'
import './GameStatsCard.css'

interface GameStatsCardProps {
  gameType: GameType
  displayName: string
  results: GameResult[]
  userStats: UserStats
  detailed?: boolean
}

export const GameStatsCard: React.FC<GameStatsCardProps> = ({
  gameType,
  displayName,
  results,
  userStats,
  detailed = false
}) => {
  // Calculate game-specific statistics
  const gameStats = useMemo(() => {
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
  }, [results, userStats, gameType])

  // Format play time
  const formatPlayTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}h ${minutes}m`
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`
    } else {
      return `${secs}s`
    }
  }

  // Format last played date
  const formatLastPlayed = (timestamp: number | null): string => {
    if (!timestamp) return 'Never'
    
    const now = Date.now()
    const diff = now - timestamp
    const days = Math.floor(diff / (24 * 60 * 60 * 1000))
    
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`
    return new Date(timestamp).toLocaleDateString()
  }

  // Get trend indicator
  const getTrendIndicator = (trend: 'improving' | 'declining' | 'neutral') => {
    switch (trend) {
      case 'improving':
        return { symbol: '↗', className: 'trend-up', text: 'Improving' }
      case 'declining':
        return { symbol: '↘', className: 'trend-down', text: 'Declining' }
      default:
        return { symbol: '→', className: 'trend-neutral', text: 'Stable' }
    }
  }

  const trendIndicator = getTrendIndicator(gameStats.recentTrend)

  if (gameStats.gamesPlayed === 0) {
    return (
      <div className="game-stats-card empty">
        <h4>{displayName}</h4>
        <p>No games played yet</p>
      </div>
    )
  }

  return (
    <div className={`game-stats-card ${detailed ? 'detailed' : ''}`}>
      <header className="card-header">
        <h4>{displayName}</h4>
        <div className={`trend-indicator ${trendIndicator.className}`}>
          <span className="trend-symbol">{trendIndicator.symbol}</span>
          <span className="trend-text">{trendIndicator.text}</span>
        </div>
      </header>

      <div className="card-content">
        {/* Primary Stats */}
        <div className="primary-stats">
          <div className="stat-item">
            <span className="stat-label">Best Score</span>
            <span className="stat-value highlight">{gameStats.bestScore}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Average Score</span>
            <span className="stat-value">{gameStats.averageScore}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Games Played</span>
            <span className="stat-value">{gameStats.gamesPlayed}</span>
          </div>
        </div>

        {/* Secondary Stats */}
        <div className="secondary-stats">
          <div className="stat-row">
            <span className="stat-label">Accuracy:</span>
            <span className="stat-value">{gameStats.averageAccuracy}%</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Average Level:</span>
            <span className="stat-value">{gameStats.averageLevel}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Play Time:</span>
            <span className="stat-value">{formatPlayTime(gameStats.totalPlayTime)}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Current Streak:</span>
            <span className="stat-value">{gameStats.currentStreak}</span>
          </div>
          <div className="stat-row">
            <span className="stat-label">Last Played:</span>
            <span className="stat-value">{formatLastPlayed(gameStats.lastPlayed)}</span>
          </div>
        </div>

        {/* Detailed Stats (only shown when detailed=true) */}
        {detailed && (
          <div className="detailed-stats">
            <div className="stat-row">
              <span className="stat-label">Consistency Score:</span>
              <span className="stat-value">{gameStats.consistencyScore}%</span>
            </div>
            
            {/* Performance Distribution */}
            <div className="performance-distribution">
              <h5>Score Distribution</h5>
              <div className="distribution-bars">
                {(() => {
                  const scores = results.map(r => r.score)
                  const maxScore = Math.max(...scores)
                  const minScore = Math.min(...scores)
                  const range = maxScore - minScore
                  
                  if (range === 0) {
                    return <div className="distribution-bar" style={{ width: '100%', height: '20px' }} />
                  }
                  
                  // Create 5 buckets
                  const buckets = Array(5).fill(0)
                  scores.forEach(score => {
                    const bucketIndex = Math.min(4, Math.floor(((score - minScore) / range) * 5))
                    buckets[bucketIndex]++
                  })
                  
                  const maxBucket = Math.max(...buckets)
                  
                  return buckets.map((count, index) => (
                    <div
                      key={index}
                      className="distribution-bar"
                      style={{
                        width: '18%',
                        height: `${(count / maxBucket) * 40 + 5}px`,
                        backgroundColor: `hsl(${120 + index * 15}, 60%, 50%)`
                      }}
                      title={`${count} games in range ${Math.round(minScore + (range * index) / 5)}-${Math.round(minScore + (range * (index + 1)) / 5)}`}
                    />
                  ))
                })()}
              </div>
            </div>

            {/* Recent Performance */}
            <div className="recent-performance">
              <h5>Last 5 Games</h5>
              <div className="recent-scores">
                {results.slice(0, 5).map((result, index) => (
                  <div
                    key={`recent-${index}`}
                    className="recent-score"
                    title={`Level ${result.level}, ${Math.round(result.accuracy * 100)}% accuracy`}
                  >
                    {result.score}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}