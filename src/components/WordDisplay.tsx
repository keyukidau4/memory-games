import React, { useEffect, useState } from 'react'
import type { WordItem } from '../types'
import styles from '../styles/word-display.module.css'

interface WordDisplayProps {
  words: WordItem[]
  displayTime: number
  isVisible: boolean
  onDisplayComplete: () => void
  size?: 'small' | 'medium' | 'large'
  animationSpeed?: 'slow' | 'normal' | 'fast'
  layout?: 'list' | 'grid'
}

export const WordDisplay: React.FC<WordDisplayProps> = ({
  words,
  displayTime,
  isVisible,
  onDisplayComplete,
  size = 'medium',
  animationSpeed = 'normal',
  layout = 'list'
}) => {
  const [timeRemaining, setTimeRemaining] = useState(displayTime)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (isVisible && words.length > 0) {
      setTimeRemaining(displayTime)
      setIsAnimating(true)
      
      const timer = setTimeout(() => {
        setIsAnimating(false)
        onDisplayComplete()
      }, displayTime)

      const countdownInterval = setInterval(() => {
        setTimeRemaining(prev => Math.max(0, prev - 100))
      }, 100)

      return () => {
        clearTimeout(timer)
        clearInterval(countdownInterval)
      }
    }
  }, [isVisible, words, displayTime, onDisplayComplete])

  if (!isVisible || words.length === 0) {
    return null
  }

  const displayClasses = [
    styles.wordDisplay,
    styles[`display${size.charAt(0).toUpperCase() + size.slice(1)}`],
    styles[`animation${animationSpeed.charAt(0).toUpperCase() + animationSpeed.slice(1)}`],
    styles[`layout${layout.charAt(0).toUpperCase() + layout.slice(1)}`],
    isAnimating ? styles.displayAnimating : ''
  ].filter(Boolean).join(' ')

  const progressPercentage = (timeRemaining / displayTime) * 100

  return (
    <div className={displayClasses} role="region" aria-label="Word list display">
      <div className={styles.displayHeader}>
        <h3 className={styles.displayTitle}>Remember these words:</h3>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
      
      <div className={styles.wordsContainer}>
        {words.map((wordItem, index) => (
          <div
            key={wordItem.id}
            className={styles.wordItem}
            style={{
              animationDelay: `${index * 0.15}s`
            }}
          >
            <span className={styles.wordText}>{wordItem.word}</span>
            {wordItem.category && (
              <span className={styles.wordCategory}>({wordItem.category})</span>
            )}
          </div>
        ))}
      </div>
      
      <div className={styles.displayFooter}>
        <div className={styles.wordCount}>
          {words.length} word{words.length !== 1 ? 's' : ''}
        </div>
        <div className={styles.timeRemaining}>
          {Math.ceil(timeRemaining / 1000)}s remaining
        </div>
      </div>
    </div>
  )
}

export default WordDisplay