import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import type { GameType, GameState, GameResult, GameConfig } from '../types'
import { GameEngine } from '../services'
import { useNavigation } from '../contexts/NavigationContext'
import { useGameAccessibility } from '../hooks/useAccessibility'
import styles from '../styles/components.module.css'
import accessibilityStyles from '../styles/accessibility.module.css'

interface GameContainerProps {
  gameType: GameType
  gameTitle: string
  children: (gameEngine: GameEngine, gameState: GameState) => React.ReactNode
  onGameComplete?: (result: GameResult) => void
  config?: Partial<GameConfig>
}

interface GameContainerState {
  gameState: GameState
  isInitialized: boolean
  isPaused: boolean
  error: string | null
  elapsedTime: number
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 10,
  timePerItem: 1000,
  sequenceStartLength: 3,
  gridSize: { rows: 4, cols: 4 },
  difficultyProgression: 'linear'
}

export const GameContainer: React.FC<GameContainerProps> = ({
  gameType,
  gameTitle,
  children,
  onGameComplete,
  config = {}
}) => {
  const { navigateToMenu } = useNavigation()

  const gameAccessibility = useGameAccessibility(gameTitle)
  const gameEngineRef = useRef<GameEngine | null>(null)
  const timerRef = useRef<number | null>(null)
  
  // Memoize the game config to prevent unnecessary re-renders
  const gameConfig = useMemo(() => ({ ...DEFAULT_CONFIG, ...config }), [config])
  
  const [containerState, setContainerState] = useState<GameContainerState>({
    gameState: {
      gameType,
      level: 1,
      score: 0,
      isActive: false,
      isComplete: false,
      startTime: 0,
      currentSequence: [],
      userInput: [],
      mistakes: 0
    },
    isInitialized: false,
    isPaused: false,
    error: null,
    elapsedTime: 0
  })

  // Initialize game engine
  useEffect(() => {
    try {
      gameEngineRef.current = new GameEngine(gameType, gameConfig)
      
      setContainerState(prev => ({
        ...prev,
        gameState: gameEngineRef.current!.getState(),
        isInitialized: true,
        error: null
      }))
    } catch (error) {
      setContainerState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to initialize game',
        isInitialized: false
      }))
    }
  }, [gameType, gameConfig])

  // Timer effect for elapsed time tracking
  useEffect(() => {
    if (containerState.gameState.isActive && !containerState.isPaused) {
      timerRef.current = window.setInterval(() => {
        setContainerState(prev => ({
          ...prev,
          elapsedTime: Date.now() - prev.gameState.startTime
        }))
      }, 100)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [containerState.gameState.isActive, containerState.isPaused, containerState.gameState.startTime])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (gameEngineRef.current) {
        gameEngineRef.current.destroy()
      }
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  // Game lifecycle methods
  const startGame = useCallback(() => {
    if (!gameEngineRef.current) return

    try {
      gameEngineRef.current.startGame()
      const newState = gameEngineRef.current.getState()
      setContainerState(prev => ({
        ...prev,
        gameState: newState,
        isPaused: false,
        error: null,
        elapsedTime: 0
      }))
      gameAccessibility.announceGameState('started', newState.score, newState.level)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start game'
      setContainerState(prev => ({
        ...prev,
        error: errorMessage
      }))
      gameAccessibility.announceToScreenReader(`Error: ${errorMessage}`, 'assertive')
    }
  }, [gameAccessibility])

  const pauseGame = useCallback(() => {
    if (!gameEngineRef.current) return

    try {
      gameEngineRef.current.pauseGame()
      setContainerState(prev => ({
        ...prev,
        gameState: gameEngineRef.current!.getState(),
        isPaused: true,
        error: null
      }))
      gameAccessibility.announceGameState('paused')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to pause game'
      setContainerState(prev => ({
        ...prev,
        error: errorMessage
      }))
      gameAccessibility.announceToScreenReader(`Error: ${errorMessage}`, 'assertive')
    }
  }, [gameAccessibility])

  const resumeGame = useCallback(() => {
    if (!gameEngineRef.current) return

    try {
      gameEngineRef.current.resumeGame()
      setContainerState(prev => ({
        ...prev,
        gameState: gameEngineRef.current!.getState(),
        isPaused: false,
        error: null
      }))
      gameAccessibility.announceGameState('resumed')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to resume game'
      setContainerState(prev => ({
        ...prev,
        error: errorMessage
      }))
      gameAccessibility.announceToScreenReader(`Error: ${errorMessage}`, 'assertive')
    }
  }, [gameAccessibility])

  const endGame = useCallback(() => {
    if (!gameEngineRef.current) return

    try {
      const result = gameEngineRef.current.endGame()
      const finalState = gameEngineRef.current.getState()
      setContainerState(prev => ({
        ...prev,
        gameState: finalState,
        isPaused: false,
        error: null
      }))
      
      gameAccessibility.announceGameState('completed', result.score, result.level)
      
      if (onGameComplete) {
        onGameComplete(result)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to end game'
      setContainerState(prev => ({
        ...prev,
        error: errorMessage
      }))
      gameAccessibility.announceToScreenReader(`Error: ${errorMessage}`, 'assertive')
    }
  }, [onGameComplete, gameAccessibility])

  const handleBackToMenu = useCallback(() => {
    if (containerState.gameState.isActive && !containerState.gameState.isComplete) {
      // Pause the game before leaving
      pauseGame()
    }
    navigateToMenu()
  }, [containerState.gameState.isActive, containerState.gameState.isComplete, pauseGame, navigateToMenu])

  // Format elapsed time for display
  const formatTime = (milliseconds: number): string => {
    const seconds = Math.floor(milliseconds / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  // Error state
  if (containerState.error) {
    return (
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.gameTitle}>Game Error</h2>
        </div>
        <div className={styles.cardBody}>
          <p>An error occurred: {containerState.error}</p>
          <div style={{ marginTop: 'var(--spacing-md)' }}>
            <button 
              className={`${styles.button} ${styles.buttonPrimary}`}
              onClick={handleBackToMenu}
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Loading state
  if (!containerState.isInitialized) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Initializing {gameTitle}...</p>
      </div>
    )
  }

  return (
    <div className={styles.card} role="main" aria-labelledby="game-title">
      {/* Game Header */}
      <header className={styles.gameHeader}>
        <div>
          <h1 id="game-title" className={styles.gameTitle}>{gameTitle}</h1>
          <div 
            style={{ display: 'flex', gap: 'var(--spacing-sm)', marginTop: 'var(--spacing-xs)' }}
            role="toolbar"
            aria-label="Game controls"
          >
            {!containerState.gameState.isActive && !containerState.gameState.isComplete && (
              <button 
                className={`${styles.button} ${styles.buttonSuccess} ${accessibilityStyles.accessibleButton}`}
                onClick={startGame}
                aria-describedby="start-game-desc"
              >
                Start Game
              </button>
            )}
            
            {containerState.gameState.isActive && !containerState.isPaused && (
              <button 
                className={`${styles.button} ${styles.buttonWarning} ${accessibilityStyles.accessibleButton}`}
                onClick={pauseGame}
                aria-describedby="pause-game-desc"
              >
                Pause
              </button>
            )}
            
            {containerState.isPaused && !containerState.gameState.isComplete && (
              <button 
                className={`${styles.button} ${styles.buttonSuccess} ${accessibilityStyles.accessibleButton}`}
                onClick={resumeGame}
                aria-describedby="resume-game-desc"
              >
                Resume
              </button>
            )}
            
            {containerState.gameState.isActive && (
              <button 
                className={`${styles.button} ${styles.buttonError} ${accessibilityStyles.accessibleButton}`}
                onClick={endGame}
                aria-describedby="end-game-desc"
              >
                End Game
              </button>
            )}
            
            <button 
              className={`${styles.button} ${styles.buttonSecondary} ${accessibilityStyles.accessibleButtonSecondary}`}
              onClick={handleBackToMenu}
              aria-label="Return to main menu"
            >
              Back to Menu
            </button>
          </div>
          
          {/* Hidden descriptions for screen readers */}
          <div className={accessibilityStyles.srOnly}>
            <p id="start-game-desc">Begin playing {gameTitle}</p>
            <p id="pause-game-desc">Pause the current game</p>
            <p id="resume-game-desc">Continue the paused game</p>
            <p id="end-game-desc">End the current game and view results</p>
          </div>
        </div>

        {/* Game Statistics */}
        <div 
          className={styles.gameStats}
          role="status"
          aria-label="Game statistics"
        >
          <div className={styles.gameStat}>
            <span className={styles.gameStatLabel}>Score</span>
            <span 
              className={styles.gameStatValue}
              aria-label={`Current score: ${containerState.gameState.score}`}
            >
              {containerState.gameState.score}
            </span>
          </div>
          
          <div className={styles.gameStat}>
            <span className={styles.gameStatLabel}>Level</span>
            <span 
              className={styles.gameStatValue}
              aria-label={`Current level: ${containerState.gameState.level}`}
            >
              {containerState.gameState.level}
            </span>
          </div>
          
          <div className={styles.gameStat}>
            <span className={styles.gameStatLabel}>Time</span>
            <span 
              className={styles.gameStatValue}
              aria-label={`Elapsed time: ${formatTime(containerState.elapsedTime)}`}
            >
              {containerState.gameState.isActive || containerState.gameState.isComplete 
                ? formatTime(containerState.elapsedTime)
                : '0:00'
              }
            </span>
          </div>
          
          <div className={styles.gameStat}>
            <span className={styles.gameStatLabel}>Mistakes</span>
            <span 
              className={styles.gameStatValue}
              aria-label={`Number of mistakes: ${containerState.gameState.mistakes}`}
            >
              {containerState.gameState.mistakes}
            </span>
          </div>
        </div>
      </header>

      {/* Game Content */}
      <div className={styles.cardBody}>
        {containerState.isPaused && (
          <div 
            className={accessibilityStyles.statusIndicator}
            role="alert"
            aria-live="polite"
            style={{ 
              textAlign: 'center', 
              padding: 'var(--spacing-lg)',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--spacing-lg)'
            }}
          >
            <h3>Game Paused</h3>
            <p>Click Resume to continue playing</p>
          </div>
        )}
        
        {containerState.gameState.isComplete && (
          <div 
            className={accessibilityStyles.accessibleSuccess}
            role="alert"
            aria-live="polite"
            style={{ 
              textAlign: 'center', 
              padding: 'var(--spacing-lg)',
              backgroundColor: 'var(--color-success)',
              color: 'white',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--spacing-lg)'
            }}
          >
            <h3>Game Complete!</h3>
            <p>Final Score: {containerState.gameState.score}</p>
            <p>Level Reached: {containerState.gameState.level}</p>
            <p>Time: {formatTime(containerState.elapsedTime)}</p>
          </div>
        )}

        <div role="application" aria-label={`${gameTitle} game area`}>
          {gameEngineRef.current && children(gameEngineRef.current, containerState.gameState)}
        </div>
      </div>
    </div>
  )
}

export default GameContainer