import { useEffect, useRef, useCallback, useState } from 'react'
import type { GameType, GameResult, GameState } from '../types'
import { PerformanceTracker, PerformanceMetrics } from '../services/PerformanceTracker'

export interface UsePerformanceTrackingOptions {
  gameType: GameType
  autoStart?: boolean
  trackFocusLoss?: boolean
}

export interface PerformanceTrackingAPI {
  startTracking: () => void
  endTracking: (gameState: GameState) => GameResult | null
  recordInteraction: (isCorrect: boolean, reactionTime?: number) => void
  recordLevelReached: (level: number) => void
  recordSequenceLength: (length: number) => void
  recordPause: () => void
  recordResume: () => void
  recordFocusLoss: () => void
  getCurrentMetrics: () => PerformanceMetrics | null
  isTracking: boolean
}

export const usePerformanceTracking = (
  options: UsePerformanceTrackingOptions
): PerformanceTrackingAPI => {
  const { gameType, autoStart = true, trackFocusLoss = true } = options
  const trackerRef = useRef<PerformanceTracker | null>(null)
  const [isTracking, setIsTracking] = useState(false)
  const interactionStartTimeRef = useRef<number>(0)

  // Initialize tracker
  useEffect(() => {
    if (!trackerRef.current) {
      trackerRef.current = new PerformanceTracker()
    }
  }, [])

  // Auto-start tracking if enabled
  useEffect(() => {
    if (autoStart && trackerRef.current && !isTracking) {
      startTracking()
    }
  }, [autoStart, gameType])

  // Set up focus loss tracking
  useEffect(() => {
    if (!trackFocusLoss || !isTracking) return

    const handleVisibilityChange = () => {
      if (document.hidden && trackerRef.current) {
        trackerRef.current.recordFocusLoss()
      }
    }

    const handleBlur = () => {
      if (trackerRef.current) {
        trackerRef.current.recordFocusLoss()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
    }
  }, [trackFocusLoss, isTracking])

  const startTracking = useCallback(() => {
    if (trackerRef.current && !isTracking) {
      trackerRef.current.startTracking(gameType)
      setIsTracking(true)
    }
  }, [gameType, isTracking])

  const endTracking = useCallback((gameState: GameState): GameResult | null => {
    if (trackerRef.current && isTracking) {
      const result = trackerRef.current.endTracking(gameState)
      setIsTracking(false)
      return result
    }
    return null
  }, [isTracking])

  const recordInteraction = useCallback((isCorrect: boolean, reactionTime?: number) => {
    if (trackerRef.current && isTracking) {
      // If no reaction time provided, calculate from when interaction started
      let calculatedReactionTime = reactionTime
      if (calculatedReactionTime === undefined && interactionStartTimeRef.current > 0) {
        calculatedReactionTime = Date.now() - interactionStartTimeRef.current
      }
      
      trackerRef.current.recordInteraction(isCorrect, calculatedReactionTime)
      interactionStartTimeRef.current = 0 // Reset for next interaction
    }
  }, [isTracking])

  const recordLevelReached = useCallback((level: number) => {
    if (trackerRef.current && isTracking) {
      trackerRef.current.recordLevelReached(level)
    }
  }, [isTracking])

  const recordSequenceLength = useCallback((length: number) => {
    if (trackerRef.current && isTracking) {
      trackerRef.current.recordSequenceLength(length)
    }
  }, [isTracking])

  const recordPause = useCallback(() => {
    if (trackerRef.current && isTracking) {
      trackerRef.current.recordPause()
    }
  }, [isTracking])

  const recordResume = useCallback(() => {
    if (trackerRef.current && isTracking) {
      trackerRef.current.recordResume()
    }
  }, [isTracking])

  const recordFocusLoss = useCallback(() => {
    if (trackerRef.current && isTracking) {
      trackerRef.current.recordFocusLoss()
    }
  }, [isTracking])

  const getCurrentMetrics = useCallback((): PerformanceMetrics | null => {
    if (trackerRef.current && isTracking) {
      return trackerRef.current.getCurrentMetrics()
    }
    return null
  }, [isTracking])

  // Helper function to mark the start of an interaction (for reaction time calculation)
  const markInteractionStart = useCallback(() => {
    interactionStartTimeRef.current = Date.now()
  }, [])

  return {
    startTracking,
    endTracking,
    recordInteraction,
    recordLevelReached,
    recordSequenceLength,
    recordPause,
    recordResume,
    recordFocusLoss,
    getCurrentMetrics,
    isTracking,
    // Additional helper
    markInteractionStart
  } as PerformanceTrackingAPI & { markInteractionStart: () => void }
}

// Hook for getting performance statistics without active tracking
export const usePerformanceStats = (gameType?: GameType) => {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const trackerRef = useRef<PerformanceTracker | null>(null)

  useEffect(() => {
    if (!trackerRef.current) {
      trackerRef.current = new PerformanceTracker()
    }
  }, [])

  useEffect(() => {
    const loadStats = async () => {
      if (!trackerRef.current) return

      setLoading(true)
      try {
        if (gameType) {
          const gameStats = trackerRef.current.getGamePerformanceStats(gameType)
          setStats(gameStats)
        } else {
          const overallStats = trackerRef.current.getOverallPerformanceStats()
          setStats(overallStats)
        }
      } catch (error) {
        console.error('Failed to load performance stats:', error)
        setStats(null)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [gameType])

  const refreshStats = useCallback(() => {
    if (!trackerRef.current) return

    try {
      if (gameType) {
        const gameStats = trackerRef.current.getGamePerformanceStats(gameType)
        setStats(gameStats)
      } else {
        const overallStats = trackerRef.current.getOverallPerformanceStats()
        setStats(overallStats)
      }
    } catch (error) {
      console.error('Failed to refresh performance stats:', error)
    }
  }, [gameType])

  return {
    stats,
    loading,
    refreshStats
  }
}