import React, { useEffect, useState } from 'react'
import styles from '../styles/number-display.module.css'

interface NumberDisplayProps {
  numbers: number[]
  displayTime: number
  isVisible: boolean
  onDisplayComplete: () => void
  size?: 'small' | 'medium' | 'large'
  animationSpeed?: 'slow' | 'normal' | 'fast'
}

export const NumberDisplay: React.FC<NumberDisplayProps> = ({
  numbers,
  displayTime,
  isVisible,
  onDisplayComplete,
  size = 'medium',
  animationSpeed = 'normal'
}) => {
  const [timeRemaining, setTimeRemaining] = useState(displayTime)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (isVisible && numbers.length > 0) {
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
  }, [isVisible, numbers, displayTime, onDisplayComplete])

  if (!isVisible || numbers.length === 0) {
    return null
  }

  const displayClasses = [
    styles.numberDisplay,
    styles[`display${size.charAt(0).toUpperCase() + size.slice(1)}`],
    styles[`animation${animationSpeed.charAt(0).toUpperCase() + animationSpeed.slice(1)}`],
    isAnimating ? styles.displayAnimating : ''
  ].filter(Boolean).join(' ')

  const progressPercentage = (timeRemaining / displayTime) * 100

  return (
    <div className={displayClasses} role="region" aria-label="Number sequence display">
      <div className={styles.displayHeader}>
        <h3 className={styles.displayTitle}>Remember these numbers:</h3>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>
      
      <div className={styles.numbersContainer}>
        {numbers.map((number, index) => (
          <div
            key={index}
            className={styles.numberItem}
            style={{
              animationDelay: `${index * 0.1}s`
            }}
          >
            {number}
          </div>
        ))}
      </div>
      
      <div className={styles.displayFooter}>
        <div className={styles.timeRemaining}>
          {Math.ceil(timeRemaining / 1000)}s remaining
        </div>
      </div>
    </div>
  )
}

export default NumberDisplay