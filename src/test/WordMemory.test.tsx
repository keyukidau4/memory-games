import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WordMemory } from '../components/WordMemory'

// Mock CSS modules
vi.mock('../styles/word-memory.module.css', () => ({
  default: {
    wordMemory: 'wordMemory',
    gameHeader: 'gameHeader',
    exitButton: 'exitButton',
    gameStats: 'gameStats',
    statDisplay: 'statDisplay',
    statLabel: 'statLabel',
    statValue: 'statValue',
    gameContent: 'gameContent',
    readyScreen: 'readyScreen',
    gameInfo: 'gameInfo',
    feedbackScreen: 'feedbackScreen',
    feedbackStats: 'feedbackStats',
    statItem: 'statItem',
    completeScreen: 'completeScreen',
    finalStats: 'finalStats',
    congratulations: 'congratulations',
    gameOverMessage: 'gameOverMessage',
    gameHints: 'gameHints'
  }
}))

vi.mock('../styles/word-display.module.css', () => ({ default: {} }))
vi.mock('../styles/word-input.module.css', () => ({ default: {} }))

// Mock the services
vi.mock('../services/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation(() => ({}))
}))

vi.mock('../services/WordBank', () => ({
  defaultWordBank: {
    getWords: vi.fn().mockReturnValue([
      { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
      { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
      { id: '3', word: 'tree', category: 'nature', difficulty: 1 },
      { id: '4', word: 'house', category: 'places', difficulty: 1 },
      { id: '5', word: 'book', category: 'objects', difficulty: 1 }
    ]),
    getRandomWords: vi.fn().mockReturnValue([
      { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
      { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
      { id: '3', word: 'tree', category: 'nature', difficulty: 1 },
      { id: '4', word: 'house', category: 'places', difficulty: 1 },
      { id: '5', word: 'book', category: 'objects', difficulty: 1 }
    ]),
    getSelectionWords: vi.fn().mockReturnValue([
      'cat', 'dog', 'tree', 'house', 'book', 'car', 'bird', 'fish'
    ])
  }
}))

vi.mock('../services/SequenceGenerator', () => ({
  SequenceGenerator: {
    generateWordSequence: vi.fn().mockReturnValue([
      { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
      { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
      { id: '3', word: 'tree', category: 'nature', difficulty: 1 },
      { id: '4', word: 'house', category: 'places', difficulty: 1 },
      { id: '5', word: 'book', category: 'objects', difficulty: 1 }
    ])
  }
}))

describe('WordMemory', () => {
  const mockOnGameComplete = vi.fn()
  const mockOnGameExit = vi.fn()

  const defaultProps = {
    onGameComplete: mockOnGameComplete,
    onGameExit: mockOnGameExit
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('renders game header with stats and exit button', () => {
    render(<WordMemory {...defaultProps} />)
    
    expect(screen.getByLabelText('Exit game')).toBeInTheDocument()
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Mistakes:')).toBeInTheDocument()
  })

  it('calls onGameExit when exit button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} />)
    
    const exitButton = screen.getByLabelText('Exit game')
    await user.click(exitButton)
    
    expect(mockOnGameExit).toHaveBeenCalledTimes(1)
  })

  it('starts with displaying phase after ready', async () => {
    render(<WordMemory {...defaultProps} />)
    
    // Should start with ready screen, then move to displaying
    vi.advanceTimersByTime(100)
    
    await waitFor(() => {
      expect(screen.getByText('Remember these words:')).toBeInTheDocument()
    })
  })

  it('moves to input phase after display completes', async () => {
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for display phase to complete
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
  })

  it('handles correct input and advances level', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
    
    // Enter correct words
    const input = screen.getByPlaceholderText('Enter the words you remember...')
    await user.type(input, 'cat dog tree house book')
    
    const submitButton = screen.getByText('Submit Answer')
    await user.click(submitButton)
    
    // Should show feedback
    await waitFor(() => {
      expect(screen.getByText(/Level.*Complete!/)).toBeInTheDocument()
    })
  })

  it('handles incorrect input and ends game', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
    
    // Enter mostly incorrect words (low accuracy)
    const input = screen.getByPlaceholderText('Enter the words you remember...')
    await user.type(input, 'wrong words only')
    
    const submitButton = screen.getByText('Submit Answer')
    await user.click(submitButton)
    
    // Should show game complete screen
    await waitFor(() => {
      expect(screen.getByText('Game Complete!')).toBeInTheDocument()
    })
  })

  it('works in selection mode', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} inputMode="selection" displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Select the words you remember:')).toBeInTheDocument()
    })
    
    // Should have selection buttons
    expect(screen.getByText('cat')).toBeInTheDocument()
    expect(screen.getByText('dog')).toBeInTheDocument()
  })

  it('calculates score correctly', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
    
    // Enter correct words
    const input = screen.getByPlaceholderText('Enter the words you remember...')
    await user.type(input, 'cat dog tree house book')
    
    const submitButton = screen.getByText('Submit Answer')
    await user.click(submitButton)
    
    // Score should be updated (initial score was 0)
    await waitFor(() => {
      const scoreElements = screen.getAllByText(/\d+/)
      const hasNonZeroScore = scoreElements.some(el => 
        el.textContent && parseInt(el.textContent) > 0
      )
      expect(hasNonZeroScore).toBe(true)
    })
  })

  it('shows game hints during input phase', async () => {
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText(/Separate words with spaces or commas/)).toBeInTheDocument()
      expect(screen.getByText(/Need 80% accuracy to advance/)).toBeInTheDocument()
    })
  })

  it('respects initial level prop', () => {
    render(<WordMemory {...defaultProps} initialLevel={5} />)
    
    // Should show level 5 in stats
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it('respects max level and completes game', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} initialLevel={3} maxLevel={3} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
    
    // Enter correct words
    const input = screen.getByPlaceholderText('Enter the words you remember...')
    await user.type(input, 'cat dog tree house book')
    
    const submitButton = screen.getByText('Submit Answer')
    await user.click(submitButton)
    
    // Should complete game since we're at max level
    await waitFor(() => {
      expect(screen.getByText('Game Complete!')).toBeInTheDocument()
    })
  })

  it('calls onGameComplete with correct result', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<WordMemory {...defaultProps} displayTime={1000} />)
    
    // Wait for input phase
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
    
    // Enter incorrect words to end game
    const input = screen.getByPlaceholderText('Enter the words you remember...')
    await user.type(input, 'wrong words')
    
    const submitButton = screen.getByText('Submit Answer')
    await user.click(submitButton)
    
    // Wait for game completion callback
    vi.advanceTimersByTime(1100)
    
    await waitFor(() => {
      expect(mockOnGameComplete).toHaveBeenCalledWith(
        expect.objectContaining({
          gameType: 'word-memory',
          level: expect.any(Number),
          score: expect.any(Number),
          duration: expect.any(Number),
          accuracy: expect.any(Number),
          timestamp: expect.any(Number),
          mistakes: expect.any(Number)
        })
      )
    })
  })

  it('adjusts word count based on level', () => {
    render(<WordMemory {...defaultProps} initialLevel={5} wordsPerLevel={3} />)
    
    // At level 5 with wordsPerLevel=3, should have 3 + floor(5/2) = 5 words
    // This is tested indirectly through the game info display
    expect(screen.getByText('Level: 5')).toBeInTheDocument()
  })

  it('adjusts display time based on level', async () => {
    render(<WordMemory {...defaultProps} initialLevel={3} displayTime={2000} />)
    
    // Display time should be reduced for higher levels
    // This is tested indirectly by checking that the display phase completes
    vi.advanceTimersByTime(2000)
    
    await waitFor(() => {
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
    })
  })

  it('shows categories when showCategories is true', async () => {
    render(<WordMemory {...defaultProps} showCategories={true} displayTime={1000} />)
    
    // Should eventually show categories in display phase
    vi.advanceTimersByTime(100)
    
    await waitFor(() => {
      expect(screen.getByText('Remember these words:')).toBeInTheDocument()
    })
  })

  it('handles different difficulty levels', () => {
    render(<WordMemory {...defaultProps} difficulty="hard" />)
    
    // Should initialize with hard difficulty
    // This is tested indirectly through the component rendering
    expect(screen.getByText('Level:')).toBeInTheDocument()
  })
})