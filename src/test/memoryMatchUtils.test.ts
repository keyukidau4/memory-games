import { describe, it, expect } from 'vitest'
import {
  shuffleArray,
  generateCardDeck,
  cardsMatch,
  allCardsMatched,
  getMatchedPairs,
  getFlippedCards,
  calculateScore,
  getAvailableGridSizes,
  isValidGridSize
} from '../utils/memoryMatchUtils'
import type { Card } from '../types/games'

describe('memoryMatchUtils', () => {
  describe('shuffleArray', () => {
    it('returns array with same length', () => {
      const original = [1, 2, 3, 4, 5]
      const shuffled = shuffleArray(original)
      expect(shuffled).toHaveLength(original.length)
    })

    it('contains all original elements', () => {
      const original = [1, 2, 3, 4, 5]
      const shuffled = shuffleArray(original)
      original.forEach(item => {
        expect(shuffled).toContain(item)
      })
    })

    it('does not modify original array', () => {
      const original = [1, 2, 3, 4, 5]
      const originalCopy = [...original]
      shuffleArray(original)
      expect(original).toEqual(originalCopy)
    })

    it('handles empty array', () => {
      const result = shuffleArray([])
      expect(result).toEqual([])
    })

    it('handles single element array', () => {
      const result = shuffleArray([1])
      expect(result).toEqual([1])
    })
  })

  describe('generateCardDeck', () => {

    it('generates correct number of cards', () => {
      const gridSize = { rows: 2, cols: 2 }
      const cards = generateCardDeck(gridSize)
      expect(cards).toHaveLength(4)
    })

    it('generates pairs of cards', () => {
      const gridSize = { rows: 2, cols: 2 }
      const cards = generateCardDeck(gridSize)
      
      const imageIds = cards.map(card => card.imageId)
      const uniqueImages = [...new Set(imageIds)]
      
      // Should have 2 pairs (2 unique images)
      expect(uniqueImages).toHaveLength(2)
      
      // Each image should appear exactly twice
      uniqueImages.forEach(imageId => {
        const count = imageIds.filter(id => id === imageId).length
        expect(count).toBe(2)
      })
    })

    it('assigns correct positions', () => {
      const gridSize = { rows: 2, cols: 2 }
      const cards = generateCardDeck(gridSize)
      
      const positions = cards.map(card => card.position)
      const expectedPositions = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 }
      ]
      
      expectedPositions.forEach(expectedPos => {
        expect(positions).toContainEqual(expectedPos)
      })
    })

    it('initializes cards with correct default state', () => {
      const gridSize = { rows: 2, cols: 2 }
      const cards = generateCardDeck(gridSize)
      
      cards.forEach(card => {
        expect(card.isFlipped).toBe(false)
        expect(card.isMatched).toBe(false)
        expect(card.id).toBeDefined()
        expect(card.imageId).toBeDefined()
      })
    })

    it('throws error for odd number of cards', () => {
      const gridSize = { rows: 3, cols: 3 } // 9 cards (odd)
      expect(() => generateCardDeck(gridSize)).toThrow('Grid size must result in an even number of cards')
    })

    it('throws error when not enough images available', () => {
      const gridSize = { rows: 10, cols: 10 } // 100 cards = 50 pairs, but only 15 images available
      expect(() => generateCardDeck(gridSize)).toThrow('Not enough card images available')
    })
  })

  describe('cardsMatch', () => {
    it('returns true for matching cards with different IDs', () => {
      const card1: Card = {
        id: 'cat_1',
        imageId: 'image_cat',
        isFlipped: true,
        isMatched: false,
        position: { row: 0, col: 0 }
      }
      const card2: Card = {
        id: 'cat_2',
        imageId: 'image_cat',
        isFlipped: true,
        isMatched: false,
        position: { row: 0, col: 1 }
      }
      
      expect(cardsMatch(card1, card2)).toBe(true)
    })

    it('returns false for non-matching cards', () => {
      const card1: Card = {
        id: 'cat_1',
        imageId: 'image_cat',
        isFlipped: true,
        isMatched: false,
        position: { row: 0, col: 0 }
      }
      const card2: Card = {
        id: 'dog_1',
        imageId: 'image_dog',
        isFlipped: true,
        isMatched: false,
        position: { row: 0, col: 1 }
      }
      
      expect(cardsMatch(card1, card2)).toBe(false)
    })

    it('returns false for same card (same ID)', () => {
      const card: Card = {
        id: 'cat_1',
        imageId: 'image_cat',
        isFlipped: true,
        isMatched: false,
        position: { row: 0, col: 0 }
      }
      
      expect(cardsMatch(card, card)).toBe(false)
    })
  })

  describe('allCardsMatched', () => {
    it('returns true when all cards are matched', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: true, isMatched: true, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'dog', isFlipped: true, isMatched: true, position: { row: 0, col: 1 } }
      ]
      
      expect(allCardsMatched(cards)).toBe(true)
    })

    it('returns false when some cards are not matched', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: true, isMatched: true, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'dog', isFlipped: false, isMatched: false, position: { row: 0, col: 1 } }
      ]
      
      expect(allCardsMatched(cards)).toBe(false)
    })

    it('returns true for empty array', () => {
      expect(allCardsMatched([])).toBe(true)
    })
  })

  describe('getMatchedPairs', () => {
    it('returns correct number of matched pairs', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: true, isMatched: true, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'cat', isFlipped: true, isMatched: true, position: { row: 0, col: 1 } },
        { id: '3', imageId: 'dog', isFlipped: false, isMatched: false, position: { row: 1, col: 0 } },
        { id: '4', imageId: 'dog', isFlipped: false, isMatched: false, position: { row: 1, col: 1 } }
      ]
      
      expect(getMatchedPairs(cards)).toBe(1)
    })

    it('returns 0 when no cards are matched', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: false, isMatched: false, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'dog', isFlipped: false, isMatched: false, position: { row: 0, col: 1 } }
      ]
      
      expect(getMatchedPairs(cards)).toBe(0)
    })
  })

  describe('getFlippedCards', () => {
    it('returns only flipped but not matched cards', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: true, isMatched: false, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'dog', isFlipped: true, isMatched: true, position: { row: 0, col: 1 } },
        { id: '3', imageId: 'bird', isFlipped: false, isMatched: false, position: { row: 1, col: 0 } }
      ]
      
      const flippedCards = getFlippedCards(cards)
      expect(flippedCards).toHaveLength(1)
      expect(flippedCards[0].id).toBe('1')
    })

    it('returns empty array when no cards are flipped', () => {
      const cards: Card[] = [
        { id: '1', imageId: 'cat', isFlipped: false, isMatched: false, position: { row: 0, col: 0 } },
        { id: '2', imageId: 'dog', isFlipped: false, isMatched: false, position: { row: 0, col: 1 } }
      ]
      
      expect(getFlippedCards(cards)).toHaveLength(0)
    })
  })

  describe('calculateScore', () => {
    it('calculates base score correctly', () => {
      const score = calculateScore(3, 5, 0, 0)
      expect(score).toBe(300) // 3 matches * 100 points
    })

    it('adds completion bonus', () => {
      const score = calculateScore(5, 5, 0, 0)
      expect(score).toBe(1000) // (5 * 100) + 500 bonus
    })

    it('subtracts mistake penalty', () => {
      const score = calculateScore(3, 5, 2, 0)
      expect(score).toBe(280) // (3 * 100) - (2 * 10)
    })

    it('subtracts time penalty', () => {
      const score = calculateScore(3, 5, 0, 30000) // 30 seconds
      expect(score).toBe(240) // (3 * 100) - (30 * 2)
    })

    it('returns minimum score of 0', () => {
      const score = calculateScore(1, 5, 20, 60000) // High penalties
      expect(score).toBe(0)
    })

    it('calculates complex score correctly', () => {
      const score = calculateScore(4, 4, 3, 45000) // Complete game with penalties
      expect(score).toBe(780) // (4 * 100) + 500 - (3 * 10) - (45 * 2) = 400 + 500 - 30 - 90 = 780
    })
  })

  describe('getAvailableGridSizes', () => {
    it('returns array of grid size options', () => {
      const gridSizes = getAvailableGridSizes()
      expect(gridSizes).toBeInstanceOf(Array)
      expect(gridSizes.length).toBeGreaterThan(0)
    })

    it('includes required properties for each grid size', () => {
      const gridSizes = getAvailableGridSizes()
      gridSizes.forEach(gridSize => {
        expect(gridSize).toHaveProperty('name')
        expect(gridSize).toHaveProperty('size')
        expect(gridSize).toHaveProperty('difficulty')
        expect(gridSize.size).toHaveProperty('rows')
        expect(gridSize.size).toHaveProperty('cols')
      })
    })

    it('includes easy difficulty option', () => {
      const gridSizes = getAvailableGridSizes()
      const easyOption = gridSizes.find(gs => gs.difficulty === 'easy')
      expect(easyOption).toBeDefined()
    })
  })

  describe('isValidGridSize', () => {
    it('returns true for valid grid sizes', () => {
      expect(isValidGridSize({ rows: 2, cols: 2 })).toBe(true)
      expect(isValidGridSize({ rows: 4, cols: 4 })).toBe(true)
    })

    it('returns false for odd number of total cards', () => {
      expect(isValidGridSize({ rows: 3, cols: 3 })).toBe(false)
    })

    it('returns false for zero or negative dimensions', () => {
      expect(isValidGridSize({ rows: 0, cols: 2 })).toBe(false)
      expect(isValidGridSize({ rows: 2, cols: 0 })).toBe(false)
      expect(isValidGridSize({ rows: -1, cols: 2 })).toBe(false)
    })

    it('returns false when too many pairs needed', () => {
      expect(isValidGridSize({ rows: 10, cols: 10 })).toBe(false) // 50 pairs needed, only 15 images
    })
  })
})