import type { Card } from '../types/games'

// Available card images
const CARD_IMAGES = [
  'image_bear', 'image_bird', 'image_bosua', 'image_buom', 'image_cat',
  'image_chicken', 'image_chimp', 'image_dog', 'image_dolphin', 'image_fish',
  'image_hucaoco', 'image_monkey', 'image_shiba', 'image_vit', 'image_voi'
]

export interface GridSize {
  rows: number
  cols: number
}

/**
 * Shuffles an array using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/**
 * Generates a deck of cards for the memory match game
 */
export function generateCardDeck(gridSize: GridSize): Card[] {
  const totalCards = gridSize.rows * gridSize.cols
  const pairsNeeded = totalCards / 2

  if (totalCards % 2 !== 0) {
    throw new Error('Grid size must result in an even number of cards')
  }

  if (pairsNeeded > CARD_IMAGES.length) {
    throw new Error(`Not enough card images available. Need ${pairsNeeded} pairs, have ${CARD_IMAGES.length} images`)
  }

  // Select random images for the pairs
  const selectedImages = shuffleArray(CARD_IMAGES).slice(0, pairsNeeded)
  
  // Create pairs of cards
  const cardPairs: Omit<Card, 'position'>[] = []
  selectedImages.forEach((imageId) => {
    // Create two cards for each image
    cardPairs.push(
      {
        id: `${imageId}_1`,
        imageId,
        isFlipped: false,
        isMatched: false
      },
      {
        id: `${imageId}_2`,
        imageId,
        isFlipped: false,
        isMatched: false
      }
    )
  })

  // Shuffle the pairs
  const shuffledCards = shuffleArray(cardPairs)

  // Assign positions
  const cards: Card[] = shuffledCards.map((card, index) => ({
    ...card,
    position: {
      row: Math.floor(index / gridSize.cols),
      col: index % gridSize.cols
    }
  }))

  return cards
}

/**
 * Checks if two cards match
 */
export function cardsMatch(card1: Card, card2: Card): boolean {
  return card1.imageId === card2.imageId && card1.id !== card2.id
}

/**
 * Checks if all cards are matched
 */
export function allCardsMatched(cards: Card[]): boolean {
  return cards.every(card => card.isMatched)
}

/**
 * Gets the number of matched pairs
 */
export function getMatchedPairs(cards: Card[]): number {
  return cards.filter(card => card.isMatched).length / 2
}

/**
 * Gets the number of flipped (but not matched) cards
 */
export function getFlippedCards(cards: Card[]): Card[] {
  return cards.filter(card => card.isFlipped && !card.isMatched)
}

/**
 * Calculates score based on matches, mistakes, and time
 */
export function calculateScore(
  matchedPairs: number,
  totalPairs: number,
  mistakes: number,
  timeElapsed: number
): number {
  const baseScore = matchedPairs * 100
  const completionBonus = matchedPairs === totalPairs ? 500 : 0
  const mistakePenalty = mistakes * 10
  const timePenalty = Math.floor(timeElapsed / 1000) * 2
  
  return Math.max(0, baseScore + completionBonus - mistakePenalty - timePenalty)
}

/**
 * Gets available grid sizes for different difficulty levels
 */
export function getAvailableGridSizes(): { name: string; size: GridSize; difficulty: string }[] {
  return [
    { name: '2x2 (Easy)', size: { rows: 2, cols: 2 }, difficulty: 'easy' },
    { name: '3x4 (Medium)', size: { rows: 3, cols: 4 }, difficulty: 'medium' },
    { name: '4x4 (Hard)', size: { rows: 4, cols: 4 }, difficulty: 'hard' },
    { name: '4x5 (Expert)', size: { rows: 4, cols: 5 }, difficulty: 'expert' },
    { name: '6x6 (Master)', size: { rows: 6, cols: 6 }, difficulty: 'master' }
  ]
}

/**
 * Validates if a grid size is supported
 */
export function isValidGridSize(gridSize: GridSize): boolean {
  const totalCards = gridSize.rows * gridSize.cols
  return (
    totalCards > 0 &&
    totalCards % 2 === 0 &&
    totalCards / 2 <= CARD_IMAGES.length &&
    gridSize.rows > 0 &&
    gridSize.cols > 0
  )
}