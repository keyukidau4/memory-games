import React, { useState, useEffect, useCallback, useRef } from 'react'
import { SequenceGrid } from './SequenceGrid'
import { GameEngine } from '../services/GameEngine'
import { SequenceGenerator } from '../services/SequenceGenerator'
import type { GameResult, GameConfig, SequenceItem } from '../types'
import styles from '../styles/sequence-memory.module.css'

interface SequenceMemoryProps {
  onGameComplete: (result: GameResult) => void
  onGameExit: () => void
  initialGridSize?: { rows: number; cols: number }
}

interface SequenceMemoryState {
  currentSequence: SequenceItem[]
  userInput: string[]
  currentSequenceIndex: number
  isPlayingSequence: boolean
  isInputPhase: boolean
  highlightedButtonId: string | undefined
  level: number
  score: number
  mistakes: number
  gameStarted: boolean
  isComplete: boolean
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 20,
  timePerItem: 1000,
  sequenceStartLength: 3,
  gridSize: { rows: 3, cols: 3 },
  difficultyProgression: 'linear'
}

export const SequenceMemory: React.FC<SequenceMemoryProps> = ({
  onGameComplete,
  onGameExit,
  initialGridSize = { rows: 3, cols: 3 }
}) => {
  const gameEngineRef = useRef<GameEngine | null>(null)
  const sequenceTimeoutRef = useRef<number | null>(null)
  const highlightTimeoutRef = useRef<number | null>(null)
  
  const [gridSize, setGridSize] = useState(initialGridSize)
  const [gameState, setGameState] = useState<SequenceMemoryState>({
    currentSequence: [],
    userInput: [],
    currentSequenceIndex: 0,
    isPlayingSequence: false,
    isInputPhase: false,
    highlightedButtonId: undefined,
    level: 1,
    score: 0,
    mistakes: 0,
    gameStarted: false,
    isComplete: false
  })

  // Initialize game engine
  useEffect(() => {
    const config = { ...DEFAULT_CONFIG, gridSize }
    gameEngineRef.current = new GameEngine('sequence-memory', config)
    
    return () => {
      gameEngineRef.current?.destroy()
      clearAllTimeouts()
    }
  }, [gridSize])

  // Clear all timeouts
  const clearAllTimeouts = useCallback(() => {
    if (sequenceTimeoutRef.current) {
      clearTimeout(sequenceTimeoutRef.current)
      sequenceTimeoutRef.current = null
    }
    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current)
      highlightTimeoutRef.current = null
    }
  }, [])

  // Generate new sequence for current level
  const generateSequence = useCallback((level: number): SequenceItem[] => {
    const sequenceLength = SequenceGenerator.calculateSequenceLength('sequence-memory', level)
    
    return SequenceGenerator.generateSequence({
      gameType: 'sequence-memory',
      level,
      sequenceLength,
      gridSize
    })
  }, [gridSize])

  // Start new round
  const startNewRound = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    const engineState = engine.getState()
    const newSequence = generateSequence(engineState.level)
    
    engine.updateSequence(newSequence.map(item => item.value))
    engine.clearUserInput()

    setGameState(prev => ({
      ...prev,
      currentSequence: newSequence,
      userInput: [],
      currentSequenceIndex: 0,
      isPlayingSequence: true,
      isInputPhase: false,
      highlightedButtonId: undefined,
      level: engineState.level,
      score: engineState.score
    }))

    // Start playing the sequence
    playSequence(newSequence)
  }, [generateSequence])

  // Play sequence with timing
  const playSequence = useCallback((sequence: SequenceItem[]) => {
    let currentIndex = 0
    
    const playNextItem = () => {
      if (currentIndex >= sequence.length) {
        // Sequence complete, start input phase
        setGameState(prev => ({
          ...prev,
          isPlayingSequence: false,
          isInputPhase: true,
          highlightedButtonId: undefined
        }))
        return
      }

      const item = sequence[currentIndex]
      const buttonId = item.value as string

      // Highlight button
      setGameState(prev => ({
        ...prev,
        highlightedButtonId: buttonId,
        currentSequenceIndex: currentIndex
      }))

      // Clear highlight after duration
      highlightTimeoutRef.current = window.setTimeout(() => {
        setGameState(prev => ({
          ...prev,
          highlightedButtonId: undefined
        }))

        // Schedule next item
        const nextDelay = currentIndex < sequence.length - 1 ? 200 : 500 // Shorter gap between items, longer before input
        sequenceTimeoutRef.current = window.setTimeout(() => {
          currentIndex++
          playNextItem()
        }, nextDelay)
      }, item.duration)
    }

    // Start with a small delay
    sequenceTimeoutRef.current = window.setTimeout(playNextItem, 500)
  }, [])

  // Handle button click during input phase
  const handleButtonClick = useCallback((buttonId: string) => {
    const engine = gameEngineRef.current
    if (!engine || !gameState.isInputPhase) return

    const engineState = engine.getState()
    if (!engineState.isActive) return

    const newUserInput = [...gameState.userInput, buttonId]
    const expectedSequence = gameState.currentSequence.map(item => item.value as string)
    const currentInputIndex = newUserInput.length - 1

    // Add input to game engine
    engine.addUserInput(buttonId)

    // Check if current input is correct
    const isCorrect = buttonId === expectedSequence[currentInputIndex]

    if (!isCorrect) {
      // Wrong input - end game
      handleGameEnd(false)
      return
    }

    setGameState(prev => ({
      ...prev,
      userInput: newUserInput
    }))

    // Check if sequence is complete
    if (newUserInput.length === expectedSequence.length) {
      // Sequence completed successfully
      handleSequenceComplete()
    }
  }, [gameState])

  // Handle successful sequence completion
  const handleSequenceComplete = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    const engineState = engine.getState()
    
    // Calculate score for this round
    const baseScore = 100
    const levelBonus = engineState.level * 20
    const speedBonus = Math.max(0, 50 - Math.floor((Date.now() - engineState.startTime) / 1000))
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
    sequenceTimeoutRef.current = window.setTimeout(() => {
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
        isPlayingSequence: false,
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
      sequenceTimeoutRef.current = window.setTimeout(() => {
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
    gameEngineRef.current = new GameEngine('sequence-memory', config)
    
    setGameState({
      currentSequence: [],
      userInput: [],
      currentSequenceIndex: 0,
      isPlayingSequence: false,
      isInputPhase: false,
      highlightedButtonId: undefined,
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
    if (gameState.isPlayingSequence || gameState.isInputPhase) return
    
    setGridSize(newSize)
    handleRestart()
  }, [gameState.isPlayingSequence, gameState.isInputPhase, handleRestart])

  // Get available grid sizes
  const getAvailableGridSizes = () => [
    { name: '3x3 (Easy)', size: { rows: 3, cols: 3 } },
    { name: '4x4 (Medium)', size: { rows: 4, cols: 4 } },
    { name: '5x5 (Hard)', size: { rows: 5, cols: 5 } }
  ]

  // Get game status message
  const getStatusMessage = () => {
    if (gameState.isComplete) {
      return `Game Over! Final Score: ${gameState.score}`
    }
    if (gameState.isPlayingSequence) {
      return `Watch the sequence... (${gameState.currentSequenceIndex + 1}/${gameState.currentSequence.length})`
    }
    if (gameState.isInputPhase) {
      return `Repeat the sequence (${gameState.userInput.length}/${gameState.currentSequence.length})`
    }
    if (!gameState.gameStarted) {
      return 'Get ready to start!'
    }
    return 'Preparing next sequence...'
  }

  return (
    <div className={styles.sequenceMemory}>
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
            <span className={styles.statLabel}>Sequence:</span>
            <span className={styles.statValue}>{gameState.currentSequence.length}</span>
          </div>
        </div>
        
        <div className={styles.gameControls}>
          <button 
            onClick={handleRestart}
            className={styles.controlButton}
            disabled={gameState.isPlayingSequence}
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
          disabled={gameState.isPlayingSequence || gameState.isInputPhase}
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

      {/* Sequence Grid */}
      <div className={styles.gameArea}>
        <SequenceGrid
          gridSize={gridSize}
          highlightedButtonId={gameState.highlightedButtonId}
          onButtonClick={handleButtonClick}
          disabled={gameState.isComplete}
          isInputPhase={gameState.isInputPhase}
          buttonSize="medium"
          highlightDuration={600}
        />
      </div>

      {/* Progress Indicator */}
      {gameState.isInputPhase && (
        <div className={styles.progressContainer}>
          <div className={styles.progressLabel}>
            Input Progress: {gameState.userInput.length} / {gameState.currentSequence.length}
          </div>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill}
              style={{ 
                width: `${(gameState.userInput.length / gameState.currentSequence.length) * 100}%` 
              }}
            />
          </div>
        </div>
      )}

      {/* Sequence Display (for debugging/reference) */}
      {process.env.NODE_ENV === 'development' && gameState.currentSequence.length > 0 && (
        <div className={styles.debugInfo}>
          <p>Sequence: {gameState.currentSequence.map(item => item.value).join(' → ')}</p>
          <p>User Input: {gameState.userInput.join(' → ')}</p>
        </div>
      )}
    </div>
  )
}

export default SequenceMemory