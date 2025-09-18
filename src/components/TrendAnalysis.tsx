import React, { useMemo } from 'react'
import type { GameType, GameResult } from '../types'
import './TrendAnalysis.css'

interface TrendAnalysisProps {
  results: GameResult[]
  gameType: GameType | 'all'
}

interface TrendData {
  overallTrend: 'improving' | 'declining' | 'stable'
  trendStrength: number // 0-100
  consistencyScore: number // 0-100
  learningRate: number // games to improve by 10%
  plateauDetection: boolean
  recommendations: string[]
  insights: {
    bestPerformanceTime: string
    worstPerformanceTime: string
    mostConsistentMetric: 'score' | 'accuracy' | 'level'
    improvementAreas: string[]
  }
}

export const TrendAnalysis: React.FC<TrendAnalysisProps> = ({ results, gameType }) => {
  const trendData = useMemo((): TrendData => {
    if (results.length < 3) {
      return {
        overallTrend: 'stable',
        trendStrength: 0,
        consistencyScore: 0,
        learningRate: 0,
        plateauDetection: false,
        recommendations: ['Play more games to get meaningful trend analysis'],
        insights: {
          bestPerformanceTime: 'N/A',
          worstPerformanceTime: 'N/A',
          mostConsistentMetric: 'score',
          improvementAreas: []
        }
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
    
    // Find best and worst performance times
    const bestResult = sortedResults.reduce((best, current) => 
      current.score > best.score ? current : best
    )
    const worstResult = sortedResults.reduce((worst, current) => 
      current.score < worst.score ? current : worst
    )
    
    const formatTime = (timestamp: number) => {
      const date = new Date(timestamp)
      const hour = date.getHours()
      if (hour < 6) return 'Late Night (12-6 AM)'
      if (hour < 12) return 'Morning (6 AM-12 PM)'
      if (hour < 18) return 'Afternoon (12-6 PM)'
      return 'Evening (6 PM-12 AM)'
    }
    
    // Determine most consistent metric
    const accuracyCV = (() => {
      const accuracies = sortedResults.map(r => r.accuracy)
      const mean = accuracies.reduce((sum, a) => sum + a, 0) / accuracies.length
      const variance = accuracies.reduce((sum, a) => sum + Math.pow(a - mean, 2), 0) / accuracies.length
      return Math.sqrt(variance) / mean
    })()
    
    const levelCV = (() => {
      const levels = sortedResults.map(r => r.level)
      const mean = levels.reduce((sum, l) => sum + l, 0) / levels.length
      const variance = levels.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) / levels.length
      return Math.sqrt(variance) / mean
    })()
    
    const mostConsistentMetric = coefficientOfVariation <= accuracyCV && coefficientOfVariation <= levelCV ? 'score' :
                                accuracyCV <= levelCV ? 'accuracy' : 'level'
    
    // Generate recommendations
    const recommendations: string[] = []
    
    if (overallTrend === 'declining') {
      recommendations.push('Consider taking a break and returning with fresh focus')
      recommendations.push('Review your strategy and try different approaches')
    } else if (overallTrend === 'stable' || plateauDetection) {
      recommendations.push('Try increasing difficulty or switching game types')
      recommendations.push('Focus on consistency rather than just high scores')
    } else {
      recommendations.push('Great progress! Keep up the consistent practice')
      recommendations.push('Consider setting higher score targets')
    }
    
    if (consistencyScore < 60) {
      recommendations.push('Work on maintaining consistent performance')
    }
    
    if (learningRate > 20) {
      recommendations.push('Consider shorter, more frequent practice sessions')
    }
    
    // Identify improvement areas
    const improvementAreas: string[] = []
    const avgAccuracy = sortedResults.reduce((sum, r) => sum + r.accuracy, 0) / n
    const avgLevel = sortedResults.reduce((sum, r) => sum + r.level, 0) / n
    const avgMistakes = sortedResults.reduce((sum, r) => sum + r.mistakes, 0) / n
    
    if (avgAccuracy < 0.8) improvementAreas.push('Accuracy')
    if (avgLevel < 5) improvementAreas.push('Reaching higher levels')
    if (avgMistakes > 3) improvementAreas.push('Reducing mistakes')
    if (consistencyScore < 70) improvementAreas.push('Consistency')
    
    return {
      overallTrend,
      trendStrength: Math.min(100, trendStrength),
      consistencyScore,
      learningRate,
      plateauDetection,
      recommendations,
      insights: {
        bestPerformanceTime: formatTime(bestResult.timestamp),
        worstPerformanceTime: formatTime(worstResult.timestamp),
        mostConsistentMetric,
        improvementAreas
      }
    }
  }, [results])

  if (results.length < 3) {
    return (
      <div className="trend-analysis insufficient-data">
        <h4>Trend Analysis</h4>
        <p>Play at least 3 games to see trend analysis</p>
        <div className="data-count">
          Current games: {results.length}
        </div>
      </div>
    )
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return { icon: '📈', color: '#4CAF50', text: 'Improving' }
      case 'declining': return { icon: '📉', color: '#F44336', text: 'Declining' }
      default: return { icon: '📊', color: '#FF9800', text: 'Stable' }
    }
  }

  const trendIcon = getTrendIcon(trendData.overallTrend)

  return (
    <div className="trend-analysis">
      <h4>Trend Analysis</h4>
      
      {/* Overall Trend */}
      <div className="trend-overview">
        <div className="trend-indicator">
          <span className="trend-icon">{trendIcon.icon}</span>
          <div className="trend-info">
            <span className="trend-label" style={{ color: trendIcon.color }}>
              {trendIcon.text}
            </span>
            <span className="trend-strength">
              Strength: {Math.round(trendData.trendStrength)}%
            </span>
          </div>
        </div>
        
        <div className="consistency-score">
          <span className="consistency-label">Consistency</span>
          <div className="consistency-bar">
            <div 
              className="consistency-fill"
              style={{ 
                width: `${trendData.consistencyScore}%`,
                backgroundColor: trendData.consistencyScore > 70 ? '#4CAF50' : 
                                trendData.consistencyScore > 40 ? '#FF9800' : '#F44336'
              }}
            />
          </div>
          <span className="consistency-value">{Math.round(trendData.consistencyScore)}%</span>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="trend-metrics">
        <div className="metric-item">
          <span className="metric-label">Learning Rate</span>
          <span className="metric-value">
            {trendData.learningRate > 0 ? `${trendData.learningRate} games` : 'N/A'}
          </span>
          <span className="metric-description">to improve by 10%</span>
        </div>
        
        <div className="metric-item">
          <span className="metric-label">Performance Plateau</span>
          <span className={`metric-value ${trendData.plateauDetection ? 'warning' : 'good'}`}>
            {trendData.plateauDetection ? 'Detected' : 'None'}
          </span>
          <span className="metric-description">
            {trendData.plateauDetection ? 'Consider new challenges' : 'Keep improving'}
          </span>
        </div>
      </div>

      {/* Insights */}
      <div className="trend-insights">
        <h5>Performance Insights</h5>
        <div className="insights-grid">
          <div className="insight-item">
            <span className="insight-label">Best Performance Time:</span>
            <span className="insight-value">{trendData.insights.bestPerformanceTime}</span>
          </div>
          <div className="insight-item">
            <span className="insight-label">Worst Performance Time:</span>
            <span className="insight-value">{trendData.insights.worstPerformanceTime}</span>
          </div>
          <div className="insight-item">
            <span className="insight-label">Most Consistent Metric:</span>
            <span className="insight-value">{trendData.insights.mostConsistentMetric}</span>
          </div>
        </div>
        
        {trendData.insights.improvementAreas.length > 0 && (
          <div className="improvement-areas">
            <span className="improvement-label">Areas for Improvement:</span>
            <div className="improvement-tags">
              {trendData.insights.improvementAreas.map((area, index) => (
                <span key={index} className="improvement-tag">{area}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recommendations */}
      <div className="trend-recommendations">
        <h5>Recommendations</h5>
        <ul className="recommendations-list">
          {trendData.recommendations.map((recommendation, index) => (
            <li key={index} className="recommendation-item">
              {recommendation}
            </li>
          ))}
        </ul>
      </div>

      {/* Data Summary */}
      <div className="trend-summary">
        <span className="summary-text">
          Analysis based on {results.length} games
          {gameType !== 'all' && ` of ${gameType}`}
        </span>
      </div>
    </div>
  )
}