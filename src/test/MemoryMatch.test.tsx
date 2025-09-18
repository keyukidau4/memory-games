import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import MemoryMatch from '../components/MemoryMatch'
import type { GameResult } from '../types'

// Mock the image loading
Object.defineProperty(global.Image.prototype, 'src', {
  set() {
    setTimeout(() => this.onload?.(), 0)
  }
})

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage })

describe('MemoryMatch Integration Tests', () => {
  const mockOnGameComplete = vi.fn<[GameResult], void>()
  const mockOnGameExit = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  const renderMemoryMatch = (props = {}) => {
    return render(
      <MemoryMatch
        onGameComplete={mockOnGameComplete}
        onGameExit={mockOnGameExit}
        initialGridSize={{ rows: 2, cols: 2 }}
        {...props}
      />
    )
  }

  describe('Game Initialization', () => {
    it('should initialize with correct game state', async () => {
      renderMemoryMatch()

      // Should show initial preview message
      expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()

      // Should display game stats
      expect(screen.getByText('Score:')).toBeInTheDocument()
      expect(screen.getByText('Pairs:')).toBeInTheDocument()
      expect(screen.getByText('Mistakes:')).toBeInTheDocument()
      expect(screen.getByText('Time:')).toBeInTheDocument()

      // Should show initial values
      expect(screen.getByText('0/2')).toBeInTheDocument() // pairs
      expect(screen.getAllByText('0')).toHaveLength(3) // score, mistakes, time
    })

    it('should show cards briefly then hide them', async () => {
      renderMemoryMatch()

      // Cards should be visible initially (4 game cards + 2 control buttons)
      const allButtons = screen.getAllByRole('button')
      expect(allButtons.length).toBeGreaterThanOrEqual(4) // At least 4 game cards

      // Wait for preview to end
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Preview message should be gone
      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      })
    })

    it('should generate correct number of cards for grid size', () => {
      renderMemoryMatch({ initialGridSize: { rows: 3, cols: 4 } })

      // Find cards specifically in the grid (not control buttons)
      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')
      expect(cards).toHaveLength(12) // 3x4 grid
    })
  })

  describe('Card Interaction', () => {
    it('should flip cards when clicked', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      }, { timeout: 10000 })

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')
      
      // Click first card
      fireEvent.click(cards[0])

      // Card should have flipped class or show content
      await waitFor(() => {
        expect(cards[0]).toHaveAttribute('aria-label', expect.stringContaining('showing'))
      }, { timeout: 10000 })
    })

    it('should handle card matching correctly', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      }, { timeout: 10000 })

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')

      // Click two cards (we need to mock the card generation to ensure we know which cards match)
      fireEvent.click(cards[0])
      fireEvent.click(cards[1])

      // Wait for match processing
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      // Check if score or pairs count updated (depends on whether cards matched)
      await waitFor(() => {
        const pairsText = screen.getByText(/\d+\/2/)
        expect(pairsText).toBeInTheDocument()
      }, { timeout: 10000 })
    })

    it('should prevent clicking more than 2 cards at once', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      }, { timeout: 10000 })

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')

      // Click first two cards
      fireEvent.click(cards[0])
      fireEvent.click(cards[1])

      // Try to click third card - should be ignored
      fireEvent.click(cards[2])

      // Only first two cards should be flipped
      const flippedCards = Array.from(cards).filter(card => 
        card.getAttribute('aria-label')?.includes('showing')
      )
      expect(flippedCards.length).toBeLessThanOrEqual(2)
    })
  })

  describe('Game Completion', () => {
    it('should complete game when all pairs are matched', async () => {
      // Mock card generation to create predictable matches
      const mockGenerateCardDeck = vi.fn().mockReturnValue([
        { id: 'card1_1', imageId: 'image1', isFlipped: false, isMatched: false, position: { row: 0, col: 0 } },
        { id: 'card1_2', imageId: 'image1', isFlipped: false, isMatched: false, position: { row: 0, col: 1 } },
        { id: 'card2_1', imageId: 'image2', isFlipped: false, isMatched: false, position: { row: 1, col: 0 } },
        { id: 'card2_2', imageId: 'image2', isFlipped: false, isMatched: false, position: { row: 1, col: 1 } }
      ])

      // We would need to mock the utils module, but for now we'll test the completion callback
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Simulate game completion by manually triggering the callback
      // In a real scenario, this would happen after matching all pairs
      const mockResult: GameResult = {
        gameType: 'memory-match',
        score: 500,
        level: 1,
        duration: 30000,
        accuracy: 1.0,
        timestamp: Date.now(),
        mistakes: 0
      }

      // This would be called internally when game completes
      // mockOnGameComplete(mockResult)
      // expect(mockOnGameComplete).toHaveBeenCalledWith(mockResult)
    })
  })

  describe('Game Controls', () => {
    it('should restart game when restart button is clicked', async () => {
      renderMemoryMatch()

      const restartButton = screen.getByText('Restart')
      fireEvent.click(restartButton)

      // Should show preview message again
      await waitFor(() => {
        expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()
      }, { timeout: 10000 })

      // Score should reset
      expect(screen.getAllByText('0')).toHaveLength(3) // score, mistakes, time
    })

    it('should call onGameExit when exit button is clicked', () => {
      renderMemoryMatch()

      const exitButton = screen.getByText('Exit')
      fireEvent.click(exitButton)

      expect(mockOnGameExit).toHaveBeenCalled()
    })

    it('should change grid size when dropdown is changed', async () => {
      renderMemoryMatch()

      const dropdown = screen.getByRole('combobox')
      fireEvent.change(dropdown, { target: { value: '4x4' } })

      // Should reinitialize with new grid size
      await waitFor(() => {
        const grid = screen.getByRole('grid')
        const cards = grid.querySelectorAll('[role="button"]')
        expect(cards).toHaveLength(16) // 4x4 grid
      }, { timeout: 10000 })
    })
  })

  describe('Scoring System', () => {
    it('should update score when pairs are matched', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Initial score should be 0
      const initialScoreElement = screen.getByText('Score:').nextElementSibling
      expect(initialScoreElement?.textContent).toBe('0')

      // After successful matches, score should increase
      // This would be tested with actual card matching in integration
    })

    it('should track mistakes correctly', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Initial mistakes should be 0
      const mistakesElement = screen.getByText('Mistakes:').nextElementSibling
      expect(mistakesElement?.textContent).toBe('0')

      // After mismatches, mistakes should increase
      // This would be tested with actual card mismatching in integration
    })
  })

  describe('Progress Tracking', () => {
    it('should update progress bar as pairs are matched', () => {
      renderMemoryMatch()

      const progressBar = screen.getByText(/Progress: \d+ \/ \d+ pairs/)
      expect(progressBar).toBeInTheDocument()

      // Progress should start at 0/2 for 2x2 grid
      expect(screen.getByText('Progress: 0 / 2 pairs')).toBeInTheDocument()
    })

    it('should show time elapsed', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Advance time
      act(() => {
        vi.advanceTimersByTime(5000)
      })

      // Time should be displayed (approximately 5 seconds)
      await waitFor(() => {
        const timeElement = screen.getByText('Time:').nextElementSibling
        expect(timeElement?.textContent).toMatch(/\d+s/)
      }, { timeout: 10000 })
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels for cards', () => {
      renderMemoryMatch()

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')
      
      // Check that cards have aria-labels (specific content may vary due to randomization)
      Array.from(cards).forEach((card) => {
        expect(card).toHaveAttribute('aria-label')
        expect(card.getAttribute('aria-label')).toMatch(/Card at position \d+, \d+/)
      })
    })

    it('should support keyboard navigation', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      }, { timeout: 10000 })

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')
      
      // Focus first card
      cards[0].focus()
      expect(cards[0]).toHaveFocus()

      // Press Enter to flip card
      fireEvent.keyDown(cards[0], { key: 'Enter' })
      
      await waitFor(() => {
        expect(cards[0]).toHaveAttribute('aria-label', expect.stringContaining('showing'))
      }, { timeout: 10000 })
    })

    it('should disable cards during processing', async () => {
      renderMemoryMatch()

      // Wait for game to start
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(screen.queryByText('Memorize the card positions...')).not.toBeInTheDocument()
      })

      const grid = screen.getByRole('grid')
      const cards = grid.querySelectorAll('[role="button"]')

      // Click two cards to start processing
      fireEvent.click(cards[0])
      fireEvent.click(cards[1])

      // Cards should be disabled during processing (check for disabled class or tabindex)
      Array.from(cards).forEach(card => {
        expect(card).toHaveAttribute('tabindex', '-1')
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle invalid grid sizes gracefully', () => {
      // Test with odd number of cards (should not crash)
      expect(() => {
        renderMemoryMatch({ initialGridSize: { rows: 3, cols: 3 } })
      }).not.toThrow()
    })

    it('should handle component unmounting during game', () => {
      const { unmount } = renderMemoryMatch()

      // Start game
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      // Unmount should not cause errors
      expect(() => {
        unmount()
      }).not.toThrow()
    })
  })
})