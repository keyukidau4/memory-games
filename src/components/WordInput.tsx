import React, { useState, useEffect, useRef } from 'react'
import type { WordItem } from '../types'
import styles from '../styles/word-input.module.css'

export type InputMode = 'typing' | 'selection'

interface WordInputProps {
  expectedWords: WordItem[]
  onSubmit: (input: string[]) => void
  onInputChange?: (input: string[]) => void
  isVisible: boolean
  disabled?: boolean
  mode?: InputMode
  selectionOptions?: string[]
  placeholder?: string
  showValidation?: boolean
  autoFocus?: boolean
  size?: 'small' | 'medium' | 'large'
  allowPartialSubmit?: boolean
}

export const WordInput: React.FC<WordInputProps> = ({
  expectedWords,
  onSubmit,
  onInputChange,
  isVisible,
  disabled = false,
  mode = 'typing',
  selectionOptions = [],
  placeholder = 'Enter the words you remember...',
  showValidation = true,
  autoFocus = true,
  size = 'medium',
  allowPartialSubmit = true
}) => {
  const [inputValue, setInputValue] = useState('')
  const [selectedWords, setSelectedWords] = useState<string[]>([])
  const [typedWords, setTypedWords] = useState<string[]>([])
  const [validationState, setValidationState] = useState<'neutral' | 'valid' | 'invalid'>('neutral')
  const [showFeedback, setShowFeedback] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const currentWords = mode === 'typing' ? typedWords : selectedWords
  const expectedWordStrings = expectedWords.map(w => w.word.toLowerCase())

  useEffect(() => {
    if (isVisible && autoFocus && mode === 'typing' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isVisible, autoFocus, mode])

  useEffect(() => {
    if (mode === 'typing') {
      // Parse typed input
      const words = inputValue
        .split(/[,\s]+/)
        .map(word => word.trim().toLowerCase())
        .filter(word => word.length > 0)
      
      setTypedWords(words)
      
      if (onInputChange) {
        onInputChange(words)
      }
    } else {
      if (onInputChange) {
        onInputChange(selectedWords)
      }
    }
  }, [inputValue, selectedWords, mode, onInputChange])

  useEffect(() => {
    // Validation logic
    if (showValidation && currentWords.length > 0) {
      const correctCount = currentWords.filter(word => 
        expectedWordStrings.includes(word.toLowerCase())
      ).length
      
      if (correctCount === expectedWords.length && currentWords.length === expectedWords.length) {
        setValidationState('valid')
      } else if (currentWords.length > expectedWords.length) {
        setValidationState('invalid')
      } else {
        setValidationState('neutral')
      }
    } else {
      setValidationState('neutral')
    }
  }, [currentWords, expectedWordStrings, expectedWords.length, showValidation])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  const handleWordSelection = (word: string) => {
    if (disabled) return
    
    setSelectedWords(prev => {
      if (prev.includes(word)) {
        return prev.filter(w => w !== word)
      } else {
        return [...prev, word]
      }
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (currentWords.length > 0 && !disabled) {
      setShowFeedback(true)
      onSubmit(currentWords)
      
      // Reset feedback after animation
      setTimeout(() => {
        setShowFeedback(false)
      }, 1000)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && currentWords.length > 0 && !disabled) {
      handleSubmit(e as any)
    }
  }

  const clearInput = () => {
    setInputValue('')
    setSelectedWords([])
    setTypedWords([])
    setValidationState('neutral')
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  const getAccuracyStats = () => {
    const correctWords = currentWords.filter(word => 
      expectedWordStrings.includes(word.toLowerCase())
    )
    const incorrectWords = currentWords.filter(word => 
      !expectedWordStrings.includes(word.toLowerCase())
    )
    const missedWords = expectedWordStrings.filter(word => 
      !currentWords.map(w => w.toLowerCase()).includes(word)
    )
    
    return {
      correct: correctWords.length,
      incorrect: incorrectWords.length,
      missed: missedWords.length,
      total: expectedWords.length
    }
  }

  if (!isVisible) {
    return null
  }

  const containerClasses = [
    styles.wordInput,
    styles[`input${size.charAt(0).toUpperCase() + size.slice(1)}`],
    styles[`mode${mode.charAt(0).toUpperCase() + mode.slice(1)}`],
    showFeedback ? styles.inputSubmitting : ''
  ].filter(Boolean).join(' ')

  const stats = getAccuracyStats()

  return (
    <div className={containerClasses} role="region" aria-label="Word input section">
      <div className={styles.inputHeader}>
        <h3 className={styles.inputTitle}>
          {mode === 'typing' ? 'Type the words you remember:' : 'Select the words you remember:'}
        </h3>
        <div className={styles.inputHint}>
          Expected: {expectedWords.length} words | Entered: {currentWords.length}
          {stats.correct > 0 && ` | Correct: ${stats.correct}`}
        </div>
      </div>

      {mode === 'typing' ? (
        <form onSubmit={handleSubmit} className={styles.inputForm}>
          <div className={styles.inputContainer}>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              className={`${styles.inputField} ${styles[validationState]} ${disabled ? styles.inputDisabled : ''}`}
              aria-label="Word list input"
              aria-describedby="input-validation"
              autoComplete="off"
              spellCheck={false}
            />
            
            {inputValue && (
              <button
                type="button"
                onClick={clearInput}
                className={styles.clearButton}
                aria-label="Clear input"
                disabled={disabled}
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.inputHelpText}>
            Separate words with spaces or commas
          </div>
        </form>
      ) : (
        <div className={styles.selectionContainer}>
          <div className={styles.selectionGrid}>
            {selectionOptions.map((word, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleWordSelection(word)}
                disabled={disabled}
                className={`${styles.selectionButton} ${
                  selectedWords.includes(word) ? styles.selectionSelected : ''
                }`}
                aria-pressed={selectedWords.includes(word)}
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={styles.inputActions}>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled || (currentWords.length === 0 && !allowPartialSubmit)}
          className={styles.submitButton}
        >
          Submit Answer
        </button>
        
        <button
          type="button"
          onClick={clearInput}
          disabled={disabled}
          className={styles.clearAllButton}
        >
          Clear All
        </button>
      </div>

      {showValidation && (
        <div id="input-validation" className={styles.validationContainer}>
          {validationState === 'valid' && (
            <div className={styles.validationMessage + ' ' + styles.validationValid}>
              ✓ Perfect! All words correct.
            </div>
          )}
          {validationState === 'invalid' && (
            <div className={styles.validationMessage + ' ' + styles.validationInvalid}>
              ⚠ Too many words or some incorrect.
            </div>
          )}
          {validationState === 'neutral' && currentWords.length > 0 && (
            <div className={styles.validationMessage + ' ' + styles.validationNeutral}>
              {stats.correct > 0 ? `${stats.correct} correct so far...` : 'Keep going...'}
            </div>
          )}
        </div>
      )}

      {currentWords.length > 0 && (
        <div className={styles.previewContainer}>
          <div className={styles.previewLabel}>Your words:</div>
          <div className={styles.previewWords}>
            {currentWords.map((word, index) => {
              const isCorrect = expectedWordStrings.includes(word.toLowerCase())
              return (
                <span 
                  key={index} 
                  className={`${styles.previewWord} ${
                    showValidation ? (isCorrect ? styles.previewCorrect : styles.previewIncorrect) : ''
                  }`}
                >
                  {word}
                </span>
              )
            })}
          </div>
          
          {showValidation && (
            <div className={styles.accuracyStats}>
              <span className={styles.statCorrect}>✓ {stats.correct}</span>
              <span className={styles.statIncorrect}>✗ {stats.incorrect}</span>
              <span className={styles.statMissed}>? {stats.missed}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default WordInput