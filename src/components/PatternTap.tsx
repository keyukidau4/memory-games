import React, { useState, useEffect, useCallback, useRef } from 'react'
import { PatternGrid } from './PatternGrid'
import { GameEngine } from '../services/GameEngine'
import { SequenceGenerator } from '../services/SequenceGenerator'
import type { GameResult, GameConfig, SequenceItem } from '../types'
import styles from '../styles/pattern-tap.module.css'

interface PatternTapProps {
  onGameComplete: (result: GameResult) => void
  onGameExit: () => void
  initialGridSize?: { rows: number; cols: number }
}

interface PatternTapState {
  currentPattern: SequenceItem[]
  userInput: string[]
  currentPatternIndex: number
  isPlayingPattern: boolean
  isInputPhase: boolean
  highlightedBoxId: string | undefined
  level: number
  score: number
  mistakes: number
  gameStarted: boolean
  isComplete: boolean
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 20,
  timePerItem: 800,
  sequenceStartLength: 3,
  gridSize: { rows: 3, cols: 3 },
  difficultyProgression: 'linear'
}

export const PatternTap: React.FC<PatternTapProps> = ({
  onGameComplete,
  onGameExit,
  initialGridSize = { rows: 3, cols: 3 }
}) => {
  const gameEngineRef = useRef<GameEngine | null>(null)
  const patternTimeoutRef = useRef<number | null>(null)
  const highlightTimeoutRef = useRef<number | null>(null)
  
  const [gridSize, setGridSize] = useState(initialGridSize)
  const [gameState, setGameState] = useState<PatternTapState>({
    currentPattern: [],
    userInput: [],
    currentPatternIndex: 0,
    isPlayingPattern: false,
    isInputPhase: false,
    highlightedBoxId: undefined,
    level: 1,
    score: 0,
    mistakes: 0,
    gameStarted: false,
    isComplete: false
  })

  // Initialize game engine
  useEffect(() => {
    const config = { ...DEFAULT_CONFIG, gridSize }
    gameEngineRef.current = new GameEngine('pattern-tap', config)
    
    return () => {
      gameEngineRef.current?.destroy()
      clearAllTimeouts()
    }
  }, [gridSize])

  // Clear all timeouts
  const clearAllTimeouts = useCallback(() => {
    if (patternTimeoutRef.current) {
      clearTimeout(patternTimeoutRef.current)
      patternTimeoutRef.current = null
    }
    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current)
      highlightTimeoutRef.current = null
    }
  }, [])

  // Generate new pattern for current level
  const generatePattern = useCallback((level: number): SequenceItem[] => {
    const patternLength = SequenceGenerator.calculateSequenceLength('pattern-tap', level)
    
    return SequenceGenerator.generateSequence({
      gameType: 'pattern-tap',
      level,
      sequenceLength: patternLength,
      gridSize
    })
  }, [gridSize])

  // Start new round
  const startNewRound = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    const engineState = engine.getState()
    const newPattern = generatePattern(engineState.level)
    
    engine.updateSequence(newPattern.map(item => item.value))
    engine.clearUserInput()

    setGameState(prev => ({
      ...prev,
      currentPattern: newPattern,
      userInput: [],
      currentPatternIndex: 0,
      isPlayingPattern: true,
      isInputPhase: false,
      highlightedBoxId: undefined,
      level: engineState.level,
      score: engineState.score
    }))

    // Start playing the pattern
    playPattern(newPattern)
  }, [generatePattern])

  // Play pattern with sequential highlighting
  const playPattern = useCallback((pattern: SequenceItem[]) => {
    let currentIndex = 0
    
    const playNextItem = () => {
      if (currentIndex >= pattern.length) {
        // Pattern complete, start input phase
        setGameState(prev => ({
          ...prev,
          isPlayingPattern: false,
          isInputPhase: true,
          highlightedBoxId: undefined
        }))
        return
      }

      const item = pattern[currentIndex]
      const boxId = item.value as string

      // Highlight box
      setGameState(prev => ({
        ...prev,
        highlightedBoxId: boxId,
        currentPatternIndex: currentIndex
      }))

      // Clear highlight after duration
      highlightTimeoutRef.current = window.setTimeout(() => {
        setGameState(prev => ({
          ...prev,
          highlightedBoxId: undefined
        }))

        // Schedule next item
        const nextDelay = currentIndex < pattern.length - 1 ? 300 : 800 // Shorter gap between items, longer before input
        patternTimeoutRef.current = window.setTimeout(() => {
          currentIndex++
          playNextItem()
        }, nextDelay)
      }, item.duration)
    }

    // Start with a small delay
    patternTimeoutRef.current = window.setTimeout(playNextItem, 800)
  }, [])

  // Handle box click during input phase
  const handleBoxClick = useCallback((boxId: string) => {
    const engine = gameEngineRef.current
    if (!engine || !gameState.isInputPhase) return

    const engineState = engine.getState()
    if (!engineState.isActive) return

    const newUserInput = [...gameState.userInput, boxId]
    const expectedPattern = gameState.currentPattern.map(item => item.value as string)
    const currentInputIndex = newUserInput.length - 1

    // Add input to game engine
    engine.addUserInput(boxId)

    // Check if current input is correct
    const isCorrect = boxId === expectedPattern[currentInputIndex]

    if (!isCorrect) {
      // Wrong input - end game
      handleGameEnd(false)
      return
    }

    setGameState(prev => ({
      ...prev,
      userInput: newUserInput
    }))

    // Check if pattern is complete
    if (newUserInput.length === expectedPattern.length) {
      // Pattern completed successfully
      handlePatternComplete()
    }
  }, [gameState])

  // Handle successful pattern completion
  const handlePatternComplete = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    const engineState = engine.getState()
    
    // Calculate score for this round
    const baseScore = 100
    const levelBonus = engineState.level * 25
    const speedBonus = Math.max(0, 75 - Math.floor((Date.now() - engineState.startTime) / 1000))
    const roundScore = baseScore + levelBonus + speedBonus

    engine.addScore(roundScore)

    // Check if max level reached
    if (engineState.level >= DEFAULT_CONFIG.maxLevel) {
      handleGameEnd(true)
      return
    }

    // Advance to next level
    engine.nextLevel()
    
    // Brief pause before next round
    patternTimeoutRef.current = window.setTimeout(() => {
      startNewRound()
    }, 1500)

  }, [startNewRound])

  // Handle game end
  const handleGameEnd = useCallback((success: boolean) => {
    const engine = gameEngineRef.current
    if (!engine) return

    clearAllTimeouts()

    if (!success) {
      engine.addMistake()
    }

    try {
      const result = engine.endGame()
      
      setGameState(prev => ({
        ...prev,
        isComplete: true,
        isInputPhase: false,
        isPlayingPattern: false,
        mistakes: result.mistakes,
        score: result.score
      }))

      // Delay before calling completion callback
      setTimeout(() => {
        onGameComplete(result)
      }, 1000)

    } catch (error) {
      console.error('Error ending game:', error)
    }
  }, [clearAllTimeouts, onGameComplete])

  // Initialize game
  const initializeGame = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    try {
      engine.startGame()
      
      setGameState(prev => ({
        ...prev,
        gameStarted: true,
        level: 1,
        score: 0,
        mistakes: 0,
        isComplete: false
      }))

      // Start first round after brief delay
      patternTimeoutRef.current = window.setTimeout(() => {
        startNewRound()
      }, 1000)

    } catch (error) {
      console.error('Failed to initialize game:', error)
    }
  }, [startNewRound])

  // Start game on mount
  useEffect(() => {
    initializeGame()
  }, [initializeGame])

  // Handle restart
  const handleRestart = useCallback(() => {
    clearAllTimeouts()
    
    gameEngineRef.current?.destroy()
    const config = { ...DEFAULT_CONFIG, gridSize }
    gameEngineRef.current = new GameEngine('pattern-tap', config)
    
    setGameState({
      currentPattern: [],
      userInput: [],
      currentPatternIndex: 0,
      isPlayingPattern: false,
      isInputPhase: false,
      highlightedBoxId: undefined,
      level: 1,
      score: 0,
      mistakes: 0,
      gameStarted: false,
      isComplete: false
    })

    initializeGame()
  }, [gridSize, initializeGame, clearAllTimeouts])

  // Handle grid size change
  const handleGridSizeChange = useCallback((newSize: { rows: number; cols: number }) => {
    if (gameState.isPlayingPattern || gameState.isInputPhase) return
    
    setGridSize(newSize)
    handleRestart()
  }, [gameState.isPlayingPattern, gameState.isInputPhase, handleRestart])

  // Get available grid sizes
  const getAvailableGridSizes = () => [
    { name: '3x3 (Easy)', size: { rows: 3, cols: 3 } },
    { name: '4x4 (Medium)', size: { rows: 4, cols: 4 } },
    { name: '2x4 (Challenge)', size: { rows: 2, cols: 4 } }
  ]

  // Get game status message
  const getStatusMessage = () => {
    if (gameState.isComplete) {
      return `Game Over! Final Score: ${gameState.score} | Pattern Length: ${gameState.currentPattern.length}`
    }
    if (gameState.isPlayingPattern) {
      return `Watch the pattern... (${gameState.currentPatternIndex + 1}/${gameState.currentPattern.length})`
    }
    if (gameState.isInputPhase) {
      return `Tap the pattern in order (${gameState.userInput.length}/${gameState.currentPattern.length})`
    }
    if (!gameState.gameStarted) {
      return 'Get ready to memorize patterns!'
    }
    return 'Preparing next pattern...'
  }

  return (
    <div className={styles.patternTap}>
      {/* Game Header */}
      <div className={styles.gameHeader}>
        <div className={styles.gameStats}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Level:</span>
            <span className={styles.statValue}>{gameState.level}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Score:</span>
            <span className={styles.statValue}>{gameState.score}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Pattern:</span>
            <span className={styles.statValue}>{gameState.currentPattern.length}</span>
          </div>
        </div>
        
        <div className={styles.gameControls}>
          <button 
            onClick={handleRestart}
            className={styles.controlButton}
            disabled={gameState.isPlayingPattern}
          >
            Restart
          </button>
          <button 
            onClick={onGameExit}
            className={styles.controlButton}
          >
            Exit
          </button>
        </div>
      </div>

      {/* Difficulty Selection */}
      <div className={styles.difficultySelector}>
        <label className={styles.selectorLabel}>Grid Size:</label>
        <select 
          value={`${gridSize.rows}x${gridSize.cols}`}
          onChange={(e) => {
            const [rows, cols] = e.target.value.split('x').map(Number)
            handleGridSizeChange({ rows, cols })
          }}
          className={styles.selectorDropdown}
          disabled={gameState.isPlayingPattern || gameState.isInputPhase}
        >
          {getAvailableGridSizes().map(({ name, size }) => (
            <option key={`${size.rows}x${size.cols}`} value={`${size.rows}x${size.cols}`}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Game Status */}
      <div className={styles.gameMessage}>
        <p>{getStatusMessage()}</p>
      </div>

      {/* Pattern Grid */}
      <div className={styles.gameArea}>
        <PatternGrid
          gridSize={gridSize}
          highlightedBoxId={gameState.highlightedBoxId}
          onBoxClick={handleBoxClick}
          disabled={gameState.isComplete}
          isInputPhase={gameState.isInputPhase}
          boxSize="medium"
          highlightDuration={DEFAULT_CONFIG.timePerItem}
        />
      </div>

      {/* Progress Indicator */}
      {gameState.isInputPhase && (
        <div className={styles.progressContainer}>
          <div className={styles.progressLabel}>
            Input Progress: {gameState.userInput.length} / {gameState.currentPattern.length}
          </div>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill}
              style={{ 
                width: `${(gameState.userInput.length / gameState.currentPattern.length) * 100}%` 
              }}
            />
          </div>
        </div>
      )}

      {/* Pattern Display (for debugging/reference) */}
      {import.meta.env.DEV && gameState.currentPattern.length > 0 && (
        <div className={styles.debugInfo}>
          <p>Pattern: {gameState.currentPattern.map(item => item.value).join(' → ')}</p>
          <p>User Input: {gameState.userInput.join(' → ')}</p>
        </div>
      )}
    </div>
  )
}

export default PatternTap