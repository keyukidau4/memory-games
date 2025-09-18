import React, { useState, useEffect, useCallback } from 'react'
import { WordDisplay } from './WordDisplay'
import { WordInput, type InputMode } from './WordInput'
import { defaultWordBank } from '../services/WordBank'
import { SequenceGenerator } from '../services/SequenceGenerator'
import type { GameState, GameResult, WordItem } from '../types'
import styles from '../styles/word-memory.module.css'

interface WordMemoryProps {
  onGameComplete: (result: GameResult) => void
  onGameExit: () => void
  initialLevel?: number
  maxLevel?: number
  inputMode?: InputMode
  displayTime?: number
  wordsPerLevel?: number
  showCategories?: boolean
  difficulty?: 'easy' | 'medium' | 'hard'
}

type GamePhase = 'ready' | 'displaying' | 'input' | 'feedback' | 'complete'

export const WordMemory: React.FC<WordMemoryProps> = ({
  onGameComplete,
  onGameExit,
  initialLevel = 1,
  maxLevel = 20,
  inputMode = 'typing',
  displayTime = 3000,
  wordsPerLevel = 5,
  showCategories = true,
  difficulty = 'medium'
}) => {
  const [gameState, setGameState] = useState<GameState>({
    gameType: 'word-memory',
    level: initialLevel,
    score: 0,
    isActive: false,
    isComplete: false,
    startTime: 0,
    currentSequence: [],
    userInput: [],
    mistakes: 0
  })

  const [gamePhase, setGamePhase] = useState<GamePhase>('ready')
  const [currentWords, setCurrentWords] = useState<WordItem[]>([])
  const [selectionOptions, setSelectionOptions] = useState<string[]>([])
  const [feedback, setFeedback] = useState<{
    correct: number
    incorrect: number
    missed: number
    accuracy: number
  } | null>(null)

  // Calculate words count based on level
  const getWordsCount = useCallback((level: number): number => {
    return Math.min(wordsPerLevel + Math.floor(level / 2), 15) // Max 15 words
  }, [wordsPerLevel])

  // Calculate display time based on level
  const getDisplayTime = useCallback((level: number, wordCount: number): number => {
    const baseTimePerWord = displayTime / wordsPerLevel
    const levelReduction = Math.min(level * 50, 500) // Max 500ms reduction
    const timePerWord = Math.max(baseTimePerWord - levelReduction, 300) // Min 300ms per word
    return timePerWord * wordCount
  }, [displayTime, wordsPerLevel])

  // Generate new word sequence
  const generateWordSequence = useCallback((level: number): WordItem[] => {
    const wordCount = getWordsCount(level)
    
    try {
      const words = SequenceGenerator.generateWordSequence(
        defaultWordBank.getWords({ difficulty }),
        wordCount,
        level
      )
      return words
    } catch (error) {
      console.error('Failed to generate word sequence:', error)
      // Fallback to random words
      return defaultWordBank.getRandomWords(wordCount, { difficulty })
    }
  }, [difficulty, getWordsCount])

  // Start new game or level
  const startLevel = useCallback(() => {
    const words = generateWordSequence(gameState.level)
    setCurrentWords(words)
    
    // Generate selection options for selection mode
    if (inputMode === 'selection') {
      const options = defaultWordBank.getSelectionWords(words, 8)
      setSelectionOptions(options)
    }

    setGameState(prev => ({
      ...prev,
      isActive: true,
      startTime: prev.startTime || Date.now(),
      currentSequence: words.map(w => w.word),
      userInput: []
    }))

    setGamePhase('displaying')
    setFeedback(null)
  }, [gameState.level, generateWordSequence, inputMode])

  // Handle display completion
  const handleDisplayComplete = useCallback(() => {
    setGamePhase('input')
  }, [])

  // Calculate score based on accuracy and level
  const calculateScore = useCallback((accuracy: number, level: number, wordCount: number): number => {
    const baseScore = Math.floor(accuracy * 100)
    const levelBonus = level * 10
    const wordBonus = wordCount * 5
    return baseScore + levelBonus + wordBonus
  }, [])

  // Handle user input submission
  const handleInputSubmit = useCallback((userWords: string[]) => {
    const expectedWords = currentWords.map(w => w.word.toLowerCase())
    const userWordsLower = userWords.map(w => w.toLowerCase())
    
    // Calculate accuracy
    const correctWords = userWordsLower.filter(word => expectedWords.includes(word))
    const incorrectWords = userWordsLower.filter(word => !expectedWords.includes(word))
    const missedWords = expectedWords.filter(word => !userWordsLower.includes(word))
    
    const accuracy = correctWords.length / expectedWords.length
    const feedbackData = {
      correct: correctWords.length,
      incorrect: incorrectWords.length,
      missed: missedWords.length,
      accuracy
    }
    
    setFeedback(feedbackData)
    
    // Update game state
    const levelScore = calculateScore(accuracy, gameState.level, currentWords.length)
    const newMistakes = gameState.mistakes + (accuracy < 1 ? 1 : 0)
    
    setGameState(prev => ({
      ...prev,
      score: prev.score + levelScore,
      userInput: userWords,
      mistakes: newMistakes
    }))

    // Determine if player advances or game ends
    if (accuracy >= 0.8) { // 80% accuracy required to advance
      if (gameState.level >= maxLevel) {
        // Game complete
        setGamePhase('complete')
        setGameState(prev => ({ ...prev, isActive: false, isComplete: true, endTime: Date.now() }))
      } else {
        // Advance to next level
        setGamePhase('feedback')
        setTimeout(() => {
          setGameState(prev => ({ ...prev, level: prev.level + 1 }))
          startLevel()
        }, 2000)
      }
    } else {
      // Game over due to low accuracy
      setGamePhase('complete')
      setGameState(prev => ({ ...prev, isActive: false, isComplete: true, endTime: Date.now() }))
    }
  }, [currentWords, gameState.level, gameState.mistakes, maxLevel, calculateScore, startLevel])

  // Handle game completion
  useEffect(() => {
    if (gameState.isComplete && gameState.endTime) {
      const result: GameResult = {
        gameType: 'word-memory',
        score: gameState.score,
        level: gameState.level,
        duration: gameState.endTime - gameState.startTime,
        accuracy: feedback?.accuracy || 0,
        timestamp: Date.now(),
        mistakes: gameState.mistakes
      }
      
      setTimeout(() => {
        onGameComplete(result)
      }, 1000)
    }
  }, [gameState.isComplete, gameState.endTime, gameState.score, gameState.level, gameState.startTime, gameState.mistakes, feedback?.accuracy, onGameComplete])

  // Initialize game
  useEffect(() => {
    if (gamePhase === 'ready') {
      startLevel()
    }
  }, [gamePhase, startLevel])

  const renderGameContent = () => {
    switch (gamePhase) {
      case 'ready':
        return (
          <div className={styles.readyScreen}>
            <h2>Word Memory</h2>
            <p>Remember the words and type them back!</p>
            <div className={styles.gameInfo}>
              <div>Level: {gameState.level}</div>
              <div>Words: {getWordsCount(gameState.level)}</div>
              <div>Mode: {inputMode === 'typing' ? 'Type words' : 'Select words'}</div>
            </div>
          </div>
        )

      case 'displaying':
        return (
          <WordDisplay
            words={currentWords}
            displayTime={getDisplayTime(gameState.level, currentWords.length)}
            isVisible={true}
            onDisplayComplete={handleDisplayComplete}
            size="medium"
            layout={showCategories ? 'list' : 'grid'}
          />
        )

      case 'input':
        return (
          <WordInput
            expectedWords={currentWords}
            onSubmit={handleInputSubmit}
            isVisible={true}
            mode={inputMode}
            selectionOptions={selectionOptions}
            showValidation={true}
            autoFocus={true}
          />
        )

      case 'feedback':
        return (
          <div className={styles.feedbackScreen}>
            <h3>Level {gameState.level} Complete!</h3>
            {feedback && (
              <div className={styles.feedbackStats}>
                <div className={styles.statItem}>
                  <span className={styles.statLabel}>Correct:</span>
                  <span className={styles.statValue}>{feedback.correct}</span>
                </div>
                <div className={styles.statItem}>
                  <span className={styles.statLabel}>Missed:</span>
                  <span className={styles.statValue}>{feedback.missed}</span>
                </div>
                <div className={styles.statItem}>
                  <span className={styles.statLabel}>Accuracy:</span>
                  <span className={styles.statValue}>{Math.round(feedback.accuracy * 100)}%</span>
                </div>
              </div>
            )}
            <p>Advancing to level {gameState.level + 1}...</p>
          </div>
        )

      case 'complete':
        return (
          <div className={styles.completeScreen}>
            <h2>Game Complete!</h2>
            <div className={styles.finalStats}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Final Level:</span>
                <span className={styles.statValue}>{gameState.level}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Total Score:</span>
                <span className={styles.statValue}>{gameState.score}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Mistakes:</span>
                <span className={styles.statValue}>{gameState.mistakes}</span>
              </div>
              {feedback && (
                <div className={styles.statItem}>
                  <span className={styles.statLabel}>Final Accuracy:</span>
                  <span className={styles.statValue}>{Math.round(feedback.accuracy * 100)}%</span>
                </div>
              )}
            </div>
            {gameState.level >= maxLevel ? (
              <p className={styles.congratulations}>Congratulations! You completed all levels!</p>
            ) : (
              <p className={styles.gameOverMessage}>
                {feedback && feedback.accuracy < 0.8 
                  ? 'Game over! You need 80% accuracy to continue.' 
                  : 'Great job!'}
              </p>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className={styles.wordMemory}>
      <div className={styles.gameHeader}>
        <button 
          onClick={onGameExit}
          className={styles.exitButton}
          aria-label="Exit game"
        >
          ← Back
        </button>
        
        <div className={styles.gameStats}>
          <div className={styles.statDisplay}>
            <span className={styles.statLabel}>Level:</span>
            <span className={styles.statValue}>{gameState.level}</span>
          </div>
          <div className={styles.statDisplay}>
            <span className={styles.statLabel}>Score:</span>
            <span className={styles.statValue}>{gameState.score}</span>
          </div>
          <div className={styles.statDisplay}>
            <span className={styles.statLabel}>Mistakes:</span>
            <span className={styles.statValue}>{gameState.mistakes}</span>
          </div>
        </div>
      </div>

      <div className={styles.gameContent}>
        {renderGameContent()}
      </div>

      {gamePhase === 'input' && (
        <div className={styles.gameHints}>
          <p>💡 Tip: {inputMode === 'typing' ? 'Separate words with spaces or commas' : 'Click on the words you remember'}</p>
          <p>🎯 Need 80% accuracy to advance to the next level</p>
        </div>
      )}
    </div>
  )
}

export default WordMemory