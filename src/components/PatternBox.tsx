import React from 'react'
import styles from '../styles/pattern-box.module.css'

interface PatternBoxProps {
  id: string
  position: { row: number; col: number }
  isHighlighted: boolean
  isActive: boolean
  onClick: (id: string) => void
  disabled?: boolean
  size?: 'small' | 'medium' | 'large'
  highlightDuration?: number
}

export const PatternBox: React.FC<PatternBoxProps> = ({
  id,
  position,
  isHighlighted,
  isActive,
  onClick,
  disabled = false,
  size = 'medium',
  highlightDuration = 600
}) => {
  const handleClick = () => {
    if (!disabled && isActive) {
      onClick(id)
    }
  }

  const boxClasses = [
    styles.patternBox,
    styles[`box${size.charAt(0).toUpperCase() + size.slice(1)}`],
    isHighlighted ? styles.boxHighlighted : '',
    !isActive ? styles.boxInactive : '',
    disabled ? styles.boxDisabled : ''
  ].filter(Boolean).join(' ')

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled && isActive) {
      e.preventDefault()
      handleClick()
    }
  }

  return (
    <button
      className={boxClasses}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={disabled || !isActive}
      aria-label={`Pattern box at position ${position.row}, ${position.col}`}
      style={{
        '--highlight-duration': `${highlightDuration}ms`
      } as React.CSSProperties}
    >
      <div className={styles.boxInner}>
        <div className={styles.boxContent}>
          <div className={styles.boxIndicator} />
        </div>
      </div>
    </button>
  )
}

export default PatternBox