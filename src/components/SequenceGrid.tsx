import React from 'react'
import SequenceButton from './SequenceButton'
import styles from '../styles/sequence-grid.module.css'

interface SequenceGridProps {
  gridSize: { rows: number; cols: number }
  highlightedButtonId?: string
  onButtonClick: (buttonId: string) => void
  disabled?: boolean
  isInputPhase?: boolean
  buttonSize?: 'small' | 'medium' | 'large'
  highlightDuration?: number
}

export const SequenceGrid: React.FC<SequenceGridProps> = ({
  gridSize,
  highlightedButtonId,
  onButtonClick,
  disabled = false,
  isInputPhase = false,
  buttonSize = 'medium',
  highlightDuration = 600
}) => {
  const generateButtons = () => {
    const buttons = []
    for (let row = 0; row < gridSize.rows; row++) {
      for (let col = 0; col < gridSize.cols; col++) {
        const buttonId = `${row}-${col}`
        buttons.push(
          <SequenceButton
            key={buttonId}
            id={buttonId}
            position={{ row, col }}
            isHighlighted={highlightedButtonId === buttonId}
            isActive={isInputPhase}
            onClick={onButtonClick}
            disabled={disabled}
            size={buttonSize}
            highlightDuration={highlightDuration}
          />
        )
      }
    }
    return buttons
  }

  const gridClasses = [
    styles.sequenceGrid,
    styles[`grid${gridSize.rows}x${gridSize.cols}`],
    disabled ? styles.gridDisabled : '',
    isInputPhase ? styles.gridInputPhase : styles.gridPlaybackPhase
  ].filter(Boolean).join(' ')

  return (
    <div 
      className={gridClasses}
      style={{
        '--grid-rows': gridSize.rows,
        '--grid-cols': gridSize.cols
      } as React.CSSProperties}
      role="grid"
      aria-label={`Sequence memory game grid with ${gridSize.rows} rows and ${gridSize.cols} columns`}
    >
      {generateButtons()}
    </div>
  )
}

export default SequenceGrid