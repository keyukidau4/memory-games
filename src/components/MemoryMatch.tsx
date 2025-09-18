import React, { useState, useEffect, useCallback, useRef } from 'react'
import { MemoryGrid, type GridSize } from './MemoryGrid'
import { GameEngine } from '../services/GameEngine'
import type { Card, GameResult, GameConfig } from '../types'
import {
  generateCardDeck,
  cardsMatch,
  allCardsMatched,
  getMatchedPairs,
  getFlippedCards,
  calculateScore,
  getAvailableGridSizes
} from '../utils/memoryMatchUtils'
import styles from '../styles/memory-match.module.css'

interface MemoryMatchProps {
  onGameComplete: (result: GameResult) => void
  onGameExit: () => void
  initialGridSize?: GridSize
}

interface MemoryMatchState {
  cards: Card[]
  flippedCards: Card[]
  matchedPairs: number
  totalPairs: number
  mistakes: number
  isProcessing: boolean
  gameStarted: boolean
  showingCards: boolean
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 5,
  timePerItem: 1000,
  sequenceStartLength: 2,
  gridSize: { rows: 3, cols: 4 },
  difficultyProgression: 'linear'
}

export const MemoryMatch: React.FC<MemoryMatchProps> = ({
  onGameComplete,
  onGameExit,
  initialGridSize = { rows: 3, cols: 4 }
}) => {
  const gameEngineRef = useRef<GameEngine | null>(null)
  const flipTimeoutRef = useRef<number | null>(null)
  const previewTimeoutRef = useRef<number | null>(null)
  
  const [gridSize, setGridSize] = useState<GridSize>(initialGridSize)
  const [gameState, setGameState] = useState<MemoryMatchState>({
    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    totalPairs: 0,
    mistakes: 0,
    isProcessing: false,
    gameStarted: false,
    showingCards: false
  })

  // Initialize game engine
  useEffect(() => {
    const config = { ...DEFAULT_CONFIG, gridSize }
    gameEngineRef.current = new GameEngine('memory-match', config)
    
    return () => {
      gameEngineRef.current?.destroy()
      if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current)
      if (previewTimeoutRef.current) clearTimeout(previewTimeoutRef.current)
    }
  }, [gridSize])

  // Initialize cards and start game
  const initializeGame = useCallback(() => {
    try {
      const newCards = generateCardDeck(gridSize)
      const totalPairs = newCards.length / 2
      
      setGameState({
        cards: newCards,
        flippedCards: [],
        matchedPairs: 0,
        totalPairs,
        mistakes: 0,
        isProcessing: false,
        gameStarted: false,
        showingCards: true
      })

      // Show all cards briefly at the start
      previewTimeoutRef.current = window.setTimeout(() => {
        setGameState(prev => ({
          ...prev,
          showingCards: false,
          gameStarted: true
        }))
        
        gameEngineRef.current?.startGame()
      }, 2000) // Show cards for 2 seconds
      
    } catch (error) {
      console.error('Failed to initialize game:', error)
    }
  }, [gridSize])

  // Start game on mount
  useEffect(() => {
    initializeGame()
  }, [initializeGame])

  // Handle card click
  const handleCardClick = useCallback((clickedCard: Card) => {
    if (!gameEngineRef.current || !gameState.gameStarted) return
    
    const engine = gameEngineRef.current
    const engineState = engine.getState()
    
    if (!engineState.isActive || gameState.isProcessing) return
    
    // Don't allow clicking already flipped or matched cards
    if (clickedCard.isFlipped || clickedCard.isMatched) return
    
    // Don't allow more than 2 cards to be flipped
    if (gameState.flippedCards.length >= 2) return

    // Flip the card
    const updatedCards = gameState.cards.map(card =>
      card.id === clickedCard.id ? { ...card, isFlipped: true } : card
    )
    
    const newFlippedCards = [...gameState.flippedCards, clickedCard]
    
    setGameState(prev => ({
      ...prev,
      cards: updatedCards,
      flippedCards: newFlippedCards,
      isProcessing: newFlippedCards.length === 2
    }))

    // Add user input to game engine
    engine.addUserInput(clickedCard.id)

    // Check for match if two cards are flipped
    if (newFlippedCards.length === 2) {
      const [firstCard, secondCard] = newFlippedCards
      const isMatch = cardsMatch(firstCard, secondCard)
      
      flipTimeoutRef.current = window.setTimeout(() => {
        if (isMatch) {
          handleMatch(firstCard, secondCard, updatedCards)
        } else {
          handleMismatch(firstCard, secondCard, updatedCards)
        }
      }, 1000) // Show cards for 1 second before processing
    }
  }, [gameState])

  // Handle successful match
  const handleMatch = useCallback((card1: Card, card2: Card, currentCards: Card[]) => {
    const engine = gameEngineRef.current
    if (!engine) return

    // Mark cards as matched
    const updatedCards = currentCards.map(card => {
      if (card.id === card1.id || card.id === card2.id) {
        return { ...card, isMatched: true, isFlipped: true }
      }
      return card
    })

    const newMatchedPairs = gameState.matchedPairs + 1
    
    // Add score for successful match
    const matchScore = 100 + (gameState.totalPairs - newMatchedPairs) * 10 // Bonus for early matches
    engine.addScore(matchScore)

    setGameState(prev => ({
      ...prev,
      cards: updatedCards,
      flippedCards: [],
      matchedPairs: newMatchedPairs,
      isProcessing: false
    }))

    // Check if game is complete
    if (allCardsMatched(updatedCards)) {
      handleGameComplete()
    }
  }, [gameState.matchedPairs, gameState.totalPairs])

  // Handle mismatch
  const handleMismatch = useCallback((card1: Card, card2: Card, currentCards: Card[]) => {
    const engine = gameEngineRef.current
    if (!engine) return

    // Flip cards back down
    const updatedCards = currentCards.map(card => {
      if (card.id === card1.id || card.id === card2.id) {
        return { ...card, isFlipped: false }
      }
      return card
    })

    // Add mistake
    engine.addMistake()

    setGameState(prev => ({
      ...prev,
      cards: updatedCards,
      flippedCards: [],
      mistakes: prev.mistakes + 1,
      isProcessing: false
    }))
  }, [])

  // Handle game completion
  const handleGameComplete = useCallback(() => {
    const engine = gameEngineRef.current
    if (!engine) return

    try {
      // Calculate final score with time bonus
      const engineState = engine.getState()
      const timeElapsed = Date.now() - engineState.startTime
      const finalScore = calculateScore(
        gameState.matchedPairs,
        gameState.totalPairs,
        gameState.mistakes,
        timeElapsed
      )
      
      // Update engine score
      engine.setScore(finalScore)
      
      // End game and get result
      const result = engine.endGame()
      onGameComplete(result)
      
    } catch (error) {
      console.error('Error completing game:', error)
    }
  }, [gameState.matchedPairs, gameState.totalPairs, gameState.mistakes, onGameComplete])

  // Handle grid size change
  const handleGridSizeChange = useCallback((newSize: GridSize) => {
    setGridSize(newSize)
    // Game will reinitialize due to useEffect dependency
  }, [])

  // Handle game restart
  const handleRestart = useCallback(() => {
    if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current)
    if (previewTimeoutRef.current) clearTimeout(previewTimeoutRef.current)
    
    gameEngineRef.current?.destroy()
    const config = { ...DEFAULT_CONFIG, gridSize }
    gameEngineRef.current = new GameEngine('memory-match', config)
    
    initializeGame()
  }, [gridSize, initializeGame])

  // Get current game stats
  const engineState = gameEngineRef.current?.getState()
  const currentScore = engineState?.score || 0
  const timeElapsed = engineState?.startTime ? Date.now() - engineState.startTime : 0

  return (
    <div className={styles.memoryMatch}>
      {/* Game Header */}
      <div className={styles.gameHeader}>
        <div className={styles.gameStats}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Score:</span>
            <span className={styles.statValue}>{currentScore}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Pairs:</span>
            <span className={styles.statValue}>{gameState.matchedPairs}/{gameState.totalPairs}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Mistakes:</span>
            <span className={styles.statValue}>{gameState.mistakes}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Time:</span>
            <span className={styles.statValue}>{Math.floor(timeElapsed / 1000)}s</span>
          </div>
        </div>
        
        <div className={styles.gameControls}>
          <button 
            onClick={handleRestart}
            className={styles.controlButton}
            disabled={gameState.isProcessing}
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
          disabled={gameState.gameStarted && engineState?.isActive}
        >
          {getAvailableGridSizes().map(({ name, size }) => (
            <option key={`${size.rows}x${size.cols}`} value={`${size.rows}x${size.cols}`}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Game Status */}
      {gameState.showingCards && (
        <div className={styles.gameMessage}>
          <p>Memorize the card positions...</p>
        </div>
      )}
      
      {!gameState.gameStarted && !gameState.showingCards && (
        <div className={styles.gameMessage}>
          <p>Get ready to start!</p>
        </div>
      )}

      {/* Memory Grid */}
      <div className={styles.gameArea}>
        <MemoryGrid
          cards={gameState.showingCards ? 
            gameState.cards.map(card => ({ ...card, isFlipped: true })) : 
            gameState.cards
          }
          onCardClick={handleCardClick}
          gridSize={gridSize}
          disabled={!gameState.gameStarted || gameState.isProcessing || gameState.showingCards}
        />
      </div>

      {/* Progress Bar */}
      <div className={styles.progressContainer}>
        <div className={styles.progressLabel}>
          Progress: {gameState.matchedPairs} / {gameState.totalPairs} pairs
        </div>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill}
            style={{ 
              width: `${(gameState.matchedPairs / gameState.totalPairs) * 100}%` 
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default MemoryMatch