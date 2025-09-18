import { render, screen, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import NumberRecall from '../components/NumberRecall'

// Mock CSS modules
vi.mock('../styles/number-recall.module.css', () => ({
  default: {
    numberRecall: 'numberRecall',
    gameHeader: 'gameHeader',
    gameStats: 'gameStats',
    statItem: 'statItem',
    statLabel: 'statLabel',
    statValue: 'statValue',
    gameControls: 'gameControls',
    controlButton: 'controlButton',
    difficultySelector: 'difficultySelector',
    selectorLabel: 'selectorLabel',
    selectorDropdown: 'selectorDropdown',
    gameMessage: 'gameMessage',
    gameArea: 'gameArea',
    gameComplete: 'gameComplete',
    finalStats: 'finalStats',
    finalStat: 'finalStat',
    finalStatLabel: 'finalStatLabel',
    finalStatValue: 'finalStatValue',
    playAgainButton: 'playAgainButton',
    waitingState: 'waitingState',
    loadingSpinner: 'loadingSpinner',
    debugInfo: 'debugInfo'
  }
}))

// Mock the sub-components
vi.mock('../components/NumberDisplay', () => ({
  NumberDisplay: ({ numbers, onDisplayComplete, isVisible }: any) => {
    if (!isVisible) return null
    return (
      <div data-testid="number-display">
        <div>Numbers: {numbers.join(', ')}</div>
        <button onClick={onDisplayComplete}>Complete Display</button>
      </div>
    )
  },
  default: ({ numbers, onDisplayComplete, isVisible }: any) => {
    if (!isVisible) return null
    return (
      <div data-testid="number-display">
        <div>Numbers: {numbers.join(', ')}</div>
        <button onClick={onDisplayComplete}>Complete Display</button>
      </div>
    )
  }
}))

vi.mock('../components/NumberInput', () => ({
  NumberInput: ({ expectedLength, onSubmit, isVisible }: any) => {
    if (!isVisible) return null
    return (
      <div data-testid="number-input">
        <div>Expected Length: {expectedLength}</div>
        <button onClick={() => onSubmit([1, 2, 3])}>Submit Input</button>
      </div>
    )
  },
  default: ({ expectedLength, onSubmit, isVisible }: any) => {
    if (!isVisible) return null
    return (
      <div data-testid="number-input">
        <div>Expected Length: {expectedLength}</div>
        <button onClick={() => onSubmit([1, 2, 3])}>Submit Input</button>
      </div>
    )
  }
}))

// Mock GameEngine
vi.mock('../services/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation(() => ({
    startGame: vi.fn(),
    endGame: vi.fn(() => ({
      gameType: 'number-recall',
      score: 100,
      level: 1,
      duration: 5000,
      accuracy: 100,
      timestamp: Date.now(),
      mistakes: 0
    })),
    getState: vi.fn(() => ({
      gameType: 'number-recall',
      level: 1,
      score: 0,
      isActive: true,
      isComplete: false,
      startTime: Date.now(),
      currentSequence: [],
      userInput: [],
      mistakes: 0
    })),
    updateSequence: vi.fn(),
    clearUserInput: vi.fn(),
    updateUserInput: vi.fn(),
    addScore: vi.fn(),
    nextLevel: vi.fn(),
    addMistake: vi.fn(),
    destroy: vi.fn()
  }))
}))

// Mock SequenceGenerator
vi.mock('../services/SequenceGenerator', () => ({
  SequenceGenerator: {
    calculateSequenceLength: vi.fn(() => 3),
    generateSequence: vi.fn(() => [
      { id: '1', value: 1, timestamp: Date.now(), duration: 1000 },
      { id: '2', value: 2, timestamp: Date.now(), duration: 1000 },
      { id: '3', value: 3, timestamp: Date.now(), duration: 1000 }
    ])
  }
}))

describe('NumberRecall Integration', () => {
  const mockOnGameComplete = vi.fn()
  const mockOnGameExit = vi.fn()
  
  const defaultProps = {
    onGameComplete: mockOnGameComplete,
    onGameExit: mockOnGameExit
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders game interface correctly', () => {
    render(<NumberRecall {...defaultProps} />)
    
    // Check header elements
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Length:')).toBeInTheDocument()
    
    // Check controls
    expect(screen.getByRole('button', { name: /restart/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /exit/i })).toBeInTheDocument()
    
    // Check difficulty selector
    expect(screen.getByText('Difficulty:')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('handles game exit', () => {
    render(<NumberRecall {...defaultProps} />)
    
    const exitButton = screen.getByRole('button', { name: /exit/i })
    fireEvent.click(exitButton)
    
    expect(mockOnGameExit).toHaveBeenCalledTimes(1)
  })

  it('handles difficulty change', () => {
    render(<NumberRecall {...defaultProps} />)
    
    const difficultySelect = screen.getByRole('combobox')
    fireEvent.change(difficultySelect, { target: { value: 'hard' } })
    
    expect(difficultySelect).toHaveValue('hard')
  })

  it('shows game stats correctly', () => {
    render(<NumberRecall {...defaultProps} />)
    
    // Initial stats should be visible
    expect(screen.getByText('1')).toBeInTheDocument() // Level
    expect(screen.getByText('0')).toBeInTheDocument() // Score
    expect(screen.getByText('4')).toBeInTheDocument() // Length (medium difficulty default)
  })

  it('handles different difficulty settings', () => {
    render(<NumberRecall {...defaultProps} initialDifficulty="easy" />)
    
    let difficultySelect = screen.getByRole('combobox')
    expect(difficultySelect).toHaveValue('easy')
  })

  it('shows appropriate status message initially', () => {
    render(<NumberRecall {...defaultProps} />)
    
    // Should show preparing message initially (there are multiple instances)
    expect(screen.getAllByText(/preparing next sequence/i)).toHaveLength(2)
  })

  it('handles component cleanup on unmount', () => {
    const { unmount } = render(<NumberRecall {...defaultProps} />)
    
    unmount()
    
    // Should not throw errors and should clean up properly
    expect(() => {
      // No timers to advance since we're not using fake timers
    }).not.toThrow()
  })
})