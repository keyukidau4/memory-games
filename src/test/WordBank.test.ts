import { describe, it, expect, beforeEach } from 'vitest'
import { WordBank, defaultWordBank } from '../services/WordBank'
import type { WordItem } from '../types'

describe('WordBank', () => {
  let wordBank: WordBank

  const mockWords: WordItem[] = [
    { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
    { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
    { id: '3', word: 'tree', category: 'nature', difficulty: 2 },
    { id: '4', word: 'mountain', category: 'nature', difficulty: 3 },
    { id: '5', word: 'computer', category: 'technology', difficulty: 2 },
    { id: '6', word: 'microscope', category: 'science', difficulty: 4 },
    { id: '7', word: 'philosophy', category: 'abstract', difficulty: 5 }
  ]

  beforeEach(() => {
    wordBank = new WordBank([...mockWords]) // Create a fresh copy
  })

  describe('constructor', () => {
    it('initializes with custom words', () => {
      expect(wordBank.getWordCount()).toBe(mockWords.length)
    })

    it('initializes with default words when no custom words provided', () => {
      const defaultBank = new WordBank()
      expect(defaultBank.getWordCount()).toBeGreaterThan(0)
    })
  })

  describe('getWords', () => {
    it('returns all words when no options provided', () => {
      const words = wordBank.getWords()
      expect(words).toHaveLength(7)
    })

    it('filters by categories', () => {
      const animalWords = wordBank.getWords({ categories: ['animals'] })
      expect(animalWords).toHaveLength(2)
      expect(animalWords.every(w => w.category === 'animals')).toBe(true)
    })

    it('filters by multiple categories', () => {
      const words = wordBank.getWords({ categories: ['animals', 'nature'] })
      expect(words).toHaveLength(4)
    })

    it('filters by difficulty', () => {
      const easyWords = wordBank.getWords({ difficulty: 'easy' })
      expect(easyWords.every(w => w.difficulty >= 1 && w.difficulty <= 2)).toBe(true)
      
      const mediumWords = wordBank.getWords({ difficulty: 'medium' })
      expect(mediumWords.every(w => w.difficulty >= 2 && w.difficulty <= 3)).toBe(true)
      
      const hardWords = wordBank.getWords({ difficulty: 'hard' })
      expect(hardWords.every(w => w.difficulty >= 3 && w.difficulty <= 5)).toBe(true)
    })

    it('filters by word length', () => {
      const shortWords = wordBank.getWords({ maxLength: 5 })
      expect(shortWords.every(w => w.word.length <= 5)).toBe(true)
      
      const longWords = wordBank.getWords({ minLength: 8 })
      expect(longWords.every(w => w.word.length >= 8)).toBe(true)
    })

    it('combines multiple filters', () => {
      const words = wordBank.getWords({
        categories: ['animals'],
        difficulty: 'easy',
        maxLength: 5
      })
      
      expect(words.every(w => 
        w.category === 'animals' && 
        w.difficulty <= 2 && 
        w.word.length <= 5
      )).toBe(true)
    })
  })

  describe('getRandomWords', () => {
    it('returns requested number of random words', () => {
      const words = wordBank.getRandomWords(3)
      expect(words).toHaveLength(3)
    })

    it('throws error when requesting more words than available', () => {
      expect(() => wordBank.getRandomWords(10)).toThrow()
    })

    it('returns different words on multiple calls', () => {
      const words1 = wordBank.getRandomWords(3)
      const words2 = wordBank.getRandomWords(3)
      
      // While it's possible they could be the same due to randomness,
      // it's very unlikely with proper shuffling
      const words1Ids = words1.map(w => w.id).sort()
      const words2Ids = words2.map(w => w.id).sort()
      
      // At least one should be different (with high probability)
      expect(words1Ids.join(',')).not.toBe(words2Ids.join(','))
    })

    it('respects filter options', () => {
      const words = wordBank.getRandomWords(2, { categories: ['animals'] })
      expect(words).toHaveLength(2)
      expect(words.every(w => w.category === 'animals')).toBe(true)
    })
  })

  describe('getSelectionWords', () => {
    it('includes all correct words', () => {
      const correctWords = [mockWords[0], mockWords[1]] // cat, dog
      const selectionWords = wordBank.getSelectionWords(correctWords, 3)
      
      expect(selectionWords).toContain('cat')
      expect(selectionWords).toContain('dog')
      expect(selectionWords).toHaveLength(5) // 2 correct + 3 distractors
    })

    it('includes distractors that are not in correct words', () => {
      const correctWords = [mockWords[0]] // cat
      const selectionWords = wordBank.getSelectionWords(correctWords, 2)
      
      expect(selectionWords).toContain('cat')
      expect(selectionWords).toHaveLength(3)
      
      // Should not contain duplicates of correct word
      const catCount = selectionWords.filter(w => w === 'cat').length
      expect(catCount).toBe(1)
    })

    it('shuffles the selection words', () => {
      const correctWords = [mockWords[0]]
      const selection1 = wordBank.getSelectionWords(correctWords, 3)
      const selection2 = wordBank.getSelectionWords(correctWords, 3)
      
      // Order should likely be different (though not guaranteed due to randomness)
      expect(selection1).not.toEqual(selection2)
    })
  })

  describe('getCategories', () => {
    it('returns all unique categories', () => {
      const categories = wordBank.getCategories()
      expect(categories).toContain('animals')
      expect(categories).toContain('nature')
      expect(categories).toContain('technology')
      expect(categories).toContain('science')
      expect(categories).toContain('abstract')
    })

    it('returns sorted categories', () => {
      const categories = wordBank.getCategories()
      const sortedCategories = [...categories].sort()
      expect(categories).toEqual(sortedCategories)
    })
  })

  describe('getWordsByCategory', () => {
    it('returns words from specific category', () => {
      const animalWords = wordBank.getWordsByCategory('animals')
      expect(animalWords).toHaveLength(2)
      expect(animalWords.every(w => w.category === 'animals')).toBe(true)
    })

    it('returns empty array for non-existent category', () => {
      const words = wordBank.getWordsByCategory('nonexistent')
      expect(words).toHaveLength(0)
    })
  })

  describe('getWordsByDifficulty', () => {
    it('returns words of specific difficulty', () => {
      const level1Words = wordBank.getWordsByDifficulty(1)
      expect(level1Words.every(w => w.difficulty === 1)).toBe(true)
    })

    it('returns empty array for non-existent difficulty', () => {
      const words = wordBank.getWordsByDifficulty(10)
      expect(words).toHaveLength(0)
    })
  })

  describe('addWords', () => {
    it('adds new words to the bank', () => {
      const initialCount = wordBank.getWordCount()
      const newWords: WordItem[] = [
        { id: '8', word: 'robot', category: 'technology', difficulty: 2 }
      ]
      
      wordBank.addWords(newWords)
      expect(wordBank.getWordCount()).toBe(initialCount + 1)
      
      const robotWord = wordBank.getWords().find(w => w.word === 'robot')
      expect(robotWord).toBeDefined()
    })

    it('prevents duplicate IDs', () => {
      const initialCount = wordBank.getWordCount()
      const duplicateWords: WordItem[] = [
        { id: '1', word: 'duplicate', category: 'test', difficulty: 1 }
      ]
      
      wordBank.addWords(duplicateWords)
      expect(wordBank.getWordCount()).toBe(initialCount) // Should not increase
    })
  })

  describe('removeWords', () => {
    it('removes words by ID', () => {
      const initialCount = wordBank.getWordCount()
      wordBank.removeWords(['1', '2'])
      
      expect(wordBank.getWordCount()).toBe(initialCount - 2)
      
      const remainingWords = wordBank.getWords()
      expect(remainingWords.find(w => w.id === '1')).toBeUndefined()
      expect(remainingWords.find(w => w.id === '2')).toBeUndefined()
    })

    it('ignores non-existent IDs', () => {
      const initialCount = wordBank.getWordCount()
      wordBank.removeWords(['nonexistent'])
      
      expect(wordBank.getWordCount()).toBe(initialCount)
    })
  })

  describe('canGenerateSequence', () => {
    it('returns true when enough words available', () => {
      expect(wordBank.canGenerateSequence(3)).toBe(true)
      expect(wordBank.canGenerateSequence(7)).toBe(true)
    })

    it('returns false when not enough words available', () => {
      expect(wordBank.canGenerateSequence(10)).toBe(false)
    })

    it('considers filter options', () => {
      expect(wordBank.canGenerateSequence(2, { categories: ['animals'] })).toBe(true)
      expect(wordBank.canGenerateSequence(5, { categories: ['animals'] })).toBe(false)
    })
  })

  describe('getStatistics', () => {
    it('returns correct statistics', () => {
      const stats = wordBank.getStatistics()
      
      expect(stats.totalWords).toBe(mockWords.length)
      expect(stats.categoryCounts.animals).toBe(2)
      expect(stats.categoryCounts.nature).toBe(2)
      expect(stats.difficultyCounts[1]).toBe(2)
      expect(stats.difficultyCounts[2]).toBe(2)
      expect(stats.averageWordLength).toBeGreaterThan(0)
    })

    it('calculates average word length correctly', () => {
      const stats = wordBank.getStatistics()
      const words = wordBank.getWords()
      const totalLength = words.reduce((sum, word) => sum + word.word.length, 0)
      const expectedAverage = totalLength / words.length
      
      expect(stats.averageWordLength).toBeCloseTo(expectedAverage, 2)
    })
  })

  describe('defaultWordBank', () => {
    it('is properly initialized', () => {
      expect(defaultWordBank.getWordCount()).toBeGreaterThan(50)
    })

    it('has words from multiple categories', () => {
      const categories = defaultWordBank.getCategories()
      expect(categories.length).toBeGreaterThan(5)
    })

    it('has words of different difficulties', () => {
      const stats = defaultWordBank.getStatistics()
      expect(Object.keys(stats.difficultyCounts).length).toBeGreaterThan(3)
    })
  })
})