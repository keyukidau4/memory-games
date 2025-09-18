import React from 'react'
import type { Card as CardType } from '../types/games'
import { Card } from './Card'
import styles from '../styles/memory-grid.module.css'

export interface GridSize {
  rows: number
  cols: number
}

interface MemoryGridProps {
  cards: CardType[]
  onCardClick: (card: CardType) => void
  gridSize: GridSize
  disabled?: boolean
  cardSize?: 'small' | 'medium' | 'large'
}

export const MemoryGrid: React.FC<MemoryGridProps> = ({
  cards,
  onCardClick,
  gridSize,
  disabled = false,
  cardSize = 'medium'
}) => {
  // Determine grid class based on size
  const getGridClass = () => {
    const totalCells = gridSize.rows * gridSize.cols
    if (totalCells <= 16) return styles.gridSmall
    if (totalCells <= 36) return styles.gridMedium
    return styles.gridLarge
  }

  // Determine card size based on grid size
  const getCardSize = () => {
    const totalCells = gridSize.rows * gridSize.cols
    if (totalCells > 36) return 'small'
    if (totalCells > 16) return 'medium'
    return cardSize
  }

  const gridClasses = [
    styles.memoryGrid,
    getGridClass(),
    disabled ? styles.gridDisabled : ''
  ].filter(Boolean).join(' ')

  const gridStyle = {
    gridTemplateColumns: `repeat(${gridSize.cols}, 1fr)`,
    gridTemplateRows: `repeat(${gridSize.rows}, 1fr)`
  }

  return (
    <div
      className={gridClasses}
      style={gridStyle}
      role="grid"
      aria-label={`Memory game grid with ${gridSize.rows} rows and ${gridSize.cols} columns`}
    >
      {cards.map((card) => (
        <div
          key={card.id}
          className={styles.gridCell}
          role="gridcell"
          aria-rowindex={card.position.row + 1}
          aria-colindex={card.position.col + 1}
        >
          <Card
            card={card}
            onClick={onCardClick}
            disabled={disabled}
            size={getCardSize()}
          />
        </div>
      ))}
    </div>
  )
}

export default MemoryGrid