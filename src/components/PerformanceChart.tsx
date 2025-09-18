import React, { useMemo, useRef, useEffect } from 'react'
import type { GameType, GameResult } from '../types'
import './PerformanceChart.css'

interface PerformanceChartProps {
  results: GameResult[]
  gameType: GameType | 'all'
  metric?: 'score' | 'accuracy' | 'level'
  height?: number
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  results,
  metric = 'score',
  height = 300
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Prepare chart data
  const chartData = useMemo(() => {
    if (results.length === 0) return null

    // Sort results by timestamp (oldest first for chart)
    const sortedResults = [...results].sort((a, b) => a.timestamp - b.timestamp)

    // Get values based on selected metric
    const values = sortedResults.map(result => {
      switch (metric) {
        case 'accuracy':
          return result.accuracy * 100
        case 'level':
          return result.level
        default:
          return result.score
      }
    })

    const timestamps = sortedResults.map(result => result.timestamp)

    // Calculate min/max for scaling
    const minValue = Math.min(...values)
    const maxValue = Math.max(...values)
    const valueRange = maxValue - minValue || 1

    // Calculate moving average (5-game window)
    const movingAverage = values.map((_, index) => {
      const start = Math.max(0, index - 2)
      const end = Math.min(values.length, index + 3)
      const window = values.slice(start, end)
      return window.reduce((sum, val) => sum + val, 0) / window.length
    })

    return {
      values,
      timestamps,
      movingAverage,
      minValue,
      maxValue,
      valueRange,
      count: values.length
    }
  }, [results, metric])

  // Draw chart
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !chartData) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { width, height: canvasHeight } = canvas
    const { values, movingAverage, minValue, maxValue, valueRange, count } = chartData

    // Clear canvas
    ctx.clearRect(0, 0, width, canvasHeight)

    // Set up drawing parameters
    const padding = 40
    const chartWidth = width - 2 * padding
    const chartHeight = canvasHeight - 2 * padding

    // Helper functions
    const getX = (index: number) => padding + (index / Math.max(1, count - 1)) * chartWidth
    const getY = (value: number) => padding + (1 - (value - minValue) / valueRange) * chartHeight

    // Draw grid lines
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 1

    // Horizontal grid lines
    const gridLines = 5
    for (let i = 0; i <= gridLines; i++) {
      const y = padding + (i / gridLines) * chartHeight
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(width - padding, y)
      ctx.stroke()

      // Y-axis labels
      const value = maxValue - (i / gridLines) * valueRange
      ctx.fillStyle = '#666'
      ctx.font = '12px Arial'
      ctx.textAlign = 'right'
      ctx.fillText(Math.round(value).toString(), padding - 10, y + 4)
    }

    // Vertical grid lines (show every 5th game if more than 10 games)
    const verticalGridInterval = count > 10 ? 5 : 1
    for (let i = 0; i < count; i += verticalGridInterval) {
      const x = getX(i)
      ctx.beginPath()
      ctx.moveTo(x, padding)
      ctx.lineTo(x, canvasHeight - padding)
      ctx.stroke()

      // X-axis labels (game number)
      ctx.fillStyle = '#666'
      ctx.font = '12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText((i + 1).toString(), x, canvasHeight - padding + 20)
    }

    // Draw axes
    ctx.strokeStyle = '#333'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, canvasHeight - padding)
    ctx.lineTo(width - padding, canvasHeight - padding)
    ctx.stroke()

    // Draw data line
    if (values.length > 1) {
      ctx.strokeStyle = '#2196F3'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(getX(0), getY(values[0]))
      
      for (let i = 1; i < values.length; i++) {
        ctx.lineTo(getX(i), getY(values[i]))
      }
      ctx.stroke()

      // Draw moving average line
      ctx.strokeStyle = '#FF9800'
      ctx.lineWidth = 2
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(getX(0), getY(movingAverage[0]))
      
      for (let i = 1; i < movingAverage.length; i++) {
        ctx.lineTo(getX(i), getY(movingAverage[i]))
      }
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Draw data points
    values.forEach((value, index) => {
      const x = getX(index)
      const y = getY(value)

      // Point circle
      ctx.fillStyle = '#2196F3'
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, 2 * Math.PI)
      ctx.fill()

      // Point border
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2
      ctx.stroke()
    })

    // Draw axis labels
    ctx.fillStyle = '#333'
    ctx.font = '14px Arial'
    ctx.textAlign = 'center'

    // X-axis label
    ctx.fillText('Game Number', width / 2, canvasHeight - 5)

    // Y-axis label (rotated)
    ctx.save()
    ctx.translate(15, canvasHeight / 2)
    ctx.rotate(-Math.PI / 2)
    const metricLabels = {
      score: 'Score',
      accuracy: 'Accuracy (%)',
      level: 'Level'
    }
    ctx.fillText(metricLabels[metric], 0, 0)
    ctx.restore()

  }, [chartData, metric, height])

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const container = canvas.parentElement
      if (!container) return

      const rect = container.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = height

      // Redraw will be triggered by the chartData dependency
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [height])

  if (!chartData || chartData.count === 0) {
    return (
      <div className="performance-chart empty">
        <p>No data available for chart</p>
      </div>
    )
  }

  if (chartData.count === 1) {
    return (
      <div className="performance-chart single-point">
        <p>Play more games to see performance trends</p>
        <div className="single-value">
          Current {metric}: {chartData.values[0]}
        </div>
      </div>
    )
  }

  return (
    <div className="performance-chart">
      <div className="chart-header">
        <div className="chart-legend">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#2196F3' }}></div>
            <span>Actual {metric}</span>
          </div>
          <div className="legend-item">
            <div className="legend-color dashed" style={{ backgroundColor: '#FF9800' }}></div>
            <span>Moving Average</span>
          </div>
        </div>
        
        <div className="chart-stats">
          <span>Games: {chartData.count}</span>
          <span>Range: {Math.round(chartData.minValue)} - {Math.round(chartData.maxValue)}</span>
          <span>
            Trend: {chartData.values[chartData.count - 1] > chartData.values[0] ? '↗' : 
                   chartData.values[chartData.count - 1] < chartData.values[0] ? '↘' : '→'}
          </span>
        </div>
      </div>

      <div className="chart-container">
        <canvas
          ref={canvasRef}
          className="chart-canvas"
          style={{ width: '100%', height: `${height}px` }}
        />
      </div>

      <div className="chart-insights">
        {(() => {
          const firstValue = chartData.values[0]
          const lastValue = chartData.values[chartData.count - 1]
          const improvement = ((lastValue - firstValue) / firstValue) * 100
          const avgValue = chartData.values.reduce((sum, val) => sum + val, 0) / chartData.count

          return (
            <div className="insights-grid">
              <div className="insight-item">
                <span className="insight-label">Overall Change:</span>
                <span className={`insight-value ${improvement >= 0 ? 'positive' : 'negative'}`}>
                  {improvement >= 0 ? '+' : ''}{Math.round(improvement)}%
                </span>
              </div>
              <div className="insight-item">
                <span className="insight-label">Average:</span>
                <span className="insight-value">{Math.round(avgValue)}</span>
              </div>
              <div className="insight-item">
                <span className="insight-label">Best:</span>
                <span className="insight-value">{Math.round(chartData.maxValue)}</span>
              </div>
            </div>
          )
        })()}
      </div>
    </div>
  )
}