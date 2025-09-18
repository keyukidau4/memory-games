import React from 'react'
import PatternBox from './PatternBox'
import styles from '../styles/pattern-grid.module.css'

interface PatternGridProps {
  gridSize: { rows: number; cols: number }
  highlightedBoxId?: string
  onBoxClick: (boxId: string) => void
  disabled?: boolean
  isInputPhase?: boolean
  boxSize?: 'small' | 'medium' | 'large'
  highlightDuration?: number
}

export const PatternGrid: React.FC<PatternGridProps> = ({
  gridSize,
  highlightedBoxId,
  onBoxClick,
  disabled = false,
  isInputPhase = false,
  boxSize = 'medium',
  highlightDuration = 600
}) => {
  const generateBoxes = () => {
    const boxes = []
    for (let row = 0; row < gridSize.rows; row++) {
      for (let col = 0; col < gridSize.cols; col++) {
        const boxId = `${row}-${col}`
        boxes.push(
          <PatternBox
            key={boxId}
            id={boxId}
            position={{ row, col }}
            isHighlighted={highlightedBoxId === boxId}
            isActive={isInputPhase}
            onClick={onBoxClick}
            disabled={disabled}
            size={boxSize}
            highlightDuration={highlightDuration}
          />
        )
      }
    }
    return boxes
  }

  const gridClasses = [
    styles.patternGrid,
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
      aria-label={`Pattern tap game grid with ${gridSize.rows} rows and ${gridSize.cols} columns`}
    >
      {generateBoxes()}
    </div>
  )
}

export default PatternGrid