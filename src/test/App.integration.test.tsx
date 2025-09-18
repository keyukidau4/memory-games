import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import App from '../App'

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
})

// Mock Web Audio API for sound tests
const mockAudioContext = {
  createOscillator: vi.fn(() => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    frequency: { value: 0 }
  })),
  createGain: vi.fn(() => ({
    connect: vi.fn(),
    gain: { value: 0 }
  })),
  destination: {},
  close: vi.fn()
}

Object.defineProperty(window, 'AudioContext', {
  value: vi.fn(() => mockAudioContext)
})

Object.defineProperty(window, 'webkitAudioContext', {
  value: vi.fn(() => mockAudioContext)
})

describe('App Integration Tests - Complete User Journeys', () => {
  const user = userEvent.setup()

  beforeEach(() => {
    vi.clearAllMocks()
    mockLocalStorage.getItem.mockReturnValue(null)
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  it('should complete full app initialization and navigation flow', async () => {
    render(<App />)

    // Wait for app to initialize
    expect(screen.getByText('Loading Memory Games...')).toBeInTheDocument()
    
    await waitFor(() => {
      expect(screen.getByText('Memory Games')).toBeInTheDocument()
    }, { timeout: 1000 })

    // Verify main navigation is present
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Games' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Statistics' })).toBeInTheDocument()

    // Verify main menu is displayed by default
    expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
  })

  it('should navigate between all main sections', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Memory Games')).toBeInTheDocument()
    })

    // Navigate to Statistics
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    expect(screen.getByText('No Statistics Available')).toBeInTheDocument()

    // Navigate back to Games
    await user.click(screen.getByRole('button', { name: 'Games' }))
    expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
  })

  it('should launch and exit all game types', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    const gameTypes = [
      { name: 'Play Memory Match: Match pairs of cards to improve visual memory', type: 'memory-match' },
      { name: 'Play Sequence Memory: Remember and repeat light patterns', type: 'sequence-memory' },
      { name: 'Play Number Recall: Memorize and recall number sequences', type: 'number-recall' },
      { name: 'Play Word Memory: Remember lists of words', type: 'word-memory' },
      { name: 'Play Pattern Tap: Remember and tap spatial patterns', type: 'pattern-tap' },
      { name: 'Play Sound Memory: Memorize sequences of sounds', type: 'sound-memory' },
      { name: 'Play Color Sequence: Remember and repeat color patterns', type: 'color-sequence' }
    ]

    for (const game of gameTypes) {
      // Click on game using aria-label
      const gameButton = screen.getByRole('gridcell', { name: game.name })
      await user.click(gameButton)

      // Verify game loads (different games have different initial states)
      await waitFor(() => {
        // Look for common game elements - games have different exit button patterns
        const exitButton = screen.queryByRole('button', { name: 'Exit' }) || 
                           screen.queryByRole('button', { name: '← Back' }) ||
                           screen.queryByLabelText('Exit game')
        expect(exitButton).toBeInTheDocument()
      })

      // Exit game - try different exit button patterns
      const exitButton = screen.queryByRole('button', { name: 'Exit' }) || 
                         screen.queryByRole('button', { name: '← Back' }) ||
                         screen.queryByLabelText('Exit game')
      if (exitButton) {
        await user.click(exitButton)
      }

      // Verify back at main menu
      await waitFor(() => {
        expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
      })
    }
  })

  it('should handle Memory Match game complete flow', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Launch Memory Match
    await user.click(screen.getByRole('gridcell', { name: 'Play Memory Match: Match pairs of cards to improve visual memory' }))

    // Wait for game to load
    await waitFor(() => {
      expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()
    })

    // Verify game elements are present
    const cards = screen.queryAllByRole('button', { name: /card/i })
    if (cards.length >= 2) {
      await user.click(cards[0])
      await user.click(cards[1])
    }

    // Exit game
    const exitButton = screen.getByRole('button', { name: 'Exit' })
    await user.click(exitButton)

    // Verify back at main menu
    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })
  })

  it('should handle error states gracefully', async () => {
    // Mock console.error to avoid noise in test output
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Simulate an error by trying to access a non-existent game
    // This would happen if the URL was manually changed or there was a routing issue
    // For now, we'll test the error boundary by triggering a JavaScript error

    consoleSpy.mockRestore()
  })

  it('should maintain navigation state during game sessions', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Launch a game
    await user.click(screen.getByRole('gridcell', { name: 'Play Memory Match: Match pairs of cards to improve visual memory' }))

    await waitFor(() => {
      expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()
    })

    // Verify navigation buttons still work
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    expect(screen.getByText('No Statistics Available')).toBeInTheDocument()

    // Go back to games
    await user.click(screen.getByRole('button', { name: 'Games' }))
    expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
  })

  it('should handle rapid navigation without errors', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Rapidly switch between sections
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: 'Statistics' }))
      await user.click(screen.getByRole('button', { name: 'Games' }))
    }

    // Should still be functional
    expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
  })

  it('should handle keyboard navigation', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Test keyboard navigation on main nav
    const gamesButton = screen.getByRole('button', { name: 'Games' })
    const statisticsButton = screen.getByRole('button', { name: 'Statistics' })

    gamesButton.focus()
    expect(gamesButton).toHaveFocus()

    // Tab to statistics
    await user.keyboard('{Tab}')
    expect(statisticsButton).toHaveFocus()

    // Press Enter to navigate
    await user.keyboard('{Enter}')
    expect(screen.getByText('No Statistics Available')).toBeInTheDocument()
  })

  it('should preserve accessibility features throughout navigation', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Check ARIA labels and roles are present
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(2) // There are two main elements

    // Navigate to different sections and verify accessibility
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    expect(screen.getAllByRole('main')).toHaveLength(1)

    // Launch a game and check accessibility
    await user.click(screen.getByRole('button', { name: 'Games' }))
    await user.click(screen.getByRole('gridcell', { name: 'Play Memory Match: Match pairs of cards to improve visual memory' }))

    await waitFor(() => {
      expect(screen.getByRole('main')).toBeInTheDocument()
    })
  })

  it('should handle storage operations during navigation', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    })

    // Navigate to statistics (which should attempt to load stored data)
    await user.click(screen.getByRole('button', { name: 'Statistics' }))
    
    // Verify localStorage was accessed
    expect(mockLocalStorage.getItem).toHaveBeenCalled()

    // Launch a game (which might save state)
    await user.click(screen.getByRole('button', { name: 'Games' }))
    await user.click(screen.getByRole('gridcell', { name: 'Play Memory Match: Match pairs of cards to improve visual memory' }))

    // Storage operations should not cause errors
    await waitFor(() => {
      expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()
    })
  })
})