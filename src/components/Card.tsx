import React from 'react'
import type { Card as CardType } from '../types/games'
import styles from '../styles/card.module.css'

interface CardProps {
  card: CardType
  onClick: (card: CardType) => void
  disabled?: boolean
  size?: 'small' | 'medium' | 'large'
}

export const Card: React.FC<CardProps> = ({ 
  card, 
  onClick, 
  disabled = false,
  size = 'medium'
}) => {
  const handleClick = () => {
    if (!disabled && !card.isFlipped && !card.isMatched) {
      onClick(card)
    }
  }

  const cardClasses = [
    styles.card,
    styles[`card${size.charAt(0).toUpperCase() + size.slice(1)}`],
    card.isFlipped || card.isMatched ? styles.cardFlipped : '',
    card.isMatched ? styles.cardMatched : '',
    disabled ? styles.cardDisabled : ''
  ].filter(Boolean).join(' ')

  return (
    <div 
      className={cardClasses}
      onClick={handleClick}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`Card at position ${card.position.row}, ${card.position.col}${card.isFlipped ? `, showing ${card.imageId}` : ''}`}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault()
          handleClick()
        }
      }}
    >
      <div className={styles.cardInner}>
        {/* Card Back */}
        <div className={styles.cardBack}>
          <div className={styles.cardBackPattern}>?</div>
        </div>
        
        {/* Card Front */}
        <div className={styles.cardFront}>
          <img 
            src={`/images/${card.imageId}.png`}
            alt={card.imageId}
            className={styles.cardImage}
            loading="lazy"
          />
        </div>
      </div>
    </div>
  )
}

export default Card