import React from 'react'
import styles from '../styles/sequence-button.module.css'

interface SequenceButtonProps {
  id: string
  position: { row: number; col: number }
  isHighlighted: boolean
  isActive: boolean
  onClick: (id: string) => void
  disabled?: boolean
  size?: 'small' | 'medium' | 'large'
  highlightDuration?: number
}

export const SequenceButton: React.FC<SequenceButtonProps> = ({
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

  const buttonClasses = [
    styles.sequenceButton,
    styles[`button${size.charAt(0).toUpperCase() + size.slice(1)}`],
    isHighlighted ? styles.buttonHighlighted : '',
    !isActive ? styles.buttonInactive : '',
    disabled ? styles.buttonDisabled : ''
  ].filter(Boolean).join(' ')

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled && isActive) {
      e.preventDefault()
      handleClick()
    }
  }

  return (
    <button
      className={buttonClasses}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={disabled || !isActive}
      aria-label={`Sequence button at position ${position.row}, ${position.col}`}
      style={{
        '--highlight-duration': `${highlightDuration}ms`
      } as React.CSSProperties}
    >
      <div className={styles.buttonInner}>
        <div className={styles.buttonContent}>
          {position.row * 3 + position.col + 1}
        </div>
      </div>
    </button>
  )
}

export default SequenceButton