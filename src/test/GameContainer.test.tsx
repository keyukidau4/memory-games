import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { GameContainer } from '../components/GameContainer'
import type { GameType } from '../types'

// Mock the navigation context
const mockNavigateToMenu = vi.fn()
vi.mock('../contexts/NavigationContext', () => ({
  useNavigation: () => ({
    navigateToMenu: mockNavigateToMenu,
    navigateToGame: vi.fn(),
    navigateToStatistics: vi.fn()
  })
}))

// Mock the GameEngine
vi.mock('../services/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation((gameType, _config) => {
    const mockInstance = {
      getState: vi.fn().mockReturnValue({
        gameType,
        level: 1,
        score: 0,
        isActive: false,
        isComplete: false,
        startTime: 0,
        currentSequence: [],
        userInput: [],
        mistakes: 0
      }),
      startGame: vi.fn(),
      pauseGame: vi.fn(),
      resumeGame: vi.fn(),
      endGame: vi.fn(),
      destroy: vi.fn(),
      clearTimeout: vi.fn()
    }

    mockInstance.startGame.mockImplementation(() => {
      mockInstance.getState.mockReturnValue({
        gameType,
        level: 1,
        score: 0,
        isActive: true,
        isComplete: false,
        startTime: Date.now(),
        currentSequence: [],
        userInput: [],
        mistakes: 0
      })
    })

    mockInstance.pauseGame.mockImplementation(() => {
      const currentState = mockInstance.getState()
      mockInstance.getState.mockReturnValue({
        ...currentState,
        isActive: false
      })
    })

    mockInstance.resumeGame.mockImplementation(() => {
      const currentState = mockInstance.getState()
      mockInstance.getState.mockReturnValue({
        ...currentState,
        isActive: true
      })
    })

    mockInstance.endGame.mockImplementation(() => {
      const currentState = mockInstance.getState()
      const result = {
        gameType,
        score: currentState.score,
        level: currentState.level,
        duration: 5000,
        accuracy: 0.8,
        timestamp: Date.now(),
        mistakes: currentState.mistakes
      }
      mockInstance.getState.mockReturnValue({
        ...currentState,
        isActive: false,
        isComplete: true,
        endTime: Date.now()
      })
      return result
    })

    return mockInstance
  })
}))

describe('GameContainer', () => {
  const defaultProps = {
    gameType: 'memory-match' as GameType,
    gameTitle: 'Memory Match',
    children: vi.fn((_gameEngine, gameState) => (
      <div data-testid="game-content">
        Game Content - Active: {gameState.isActive.toString()}
      </div>
    ))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders game container with title and initial state', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Memory Match')).toBeInTheDocument()
    })
    
    expect(screen.getByText('Start Game')).toBeInTheDocument()
    expect(screen.getByText('Back to Menu')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument() // Score
    expect(screen.getByText('1')).toBeInTheDocument() // Level
    expect(screen.getByText('0:00')).toBeInTheDocument() // Time
  })

  it('shows loading state initially', () => {
    render(<GameContainer {...defaultProps} />)
    
    expect(screen.getByText('Initializing Memory Match...')).toBeInTheDocument()
  })

  it('starts game when start button is clicked', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Start Game')).toBeInTheDocument()
    })
    
    const startButton = screen.getByText('Start Game')
    fireEvent.click(startButton)
    
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument()
    })
    
    expect(screen.getByText('End Game')).toBeInTheDocument()
    expect(screen.queryByText('Start Game')).not.toBeInTheDocument()
  })

  it('pauses and resumes game correctly', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Start Game')).toBeInTheDocument()
    })
    
    // Start the game
    fireEvent.click(screen.getByText('Start Game'))
    
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument()
    })
    
    // Pause the game
    fireEvent.click(screen.getByText('Pause'))
    
    await waitFor(() => {
      expect(screen.getByText('Game Paused')).toBeInTheDocument()
      expect(screen.getByText('Resume')).toBeInTheDocument()
    })
    
    // Resume the game
    fireEvent.click(screen.getByText('Resume'))
    
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument()
      expect(screen.queryByText('Game Paused')).not.toBeInTheDocument()
    })
  })

  it('ends game and shows completion message', async () => {
    const onGameComplete = vi.fn()
    render(<GameContainer {...defaultProps} onGameComplete={onGameComplete} />)
    
    await waitFor(() => {
      expect(screen.getByText('Start Game')).toBeInTheDocument()
    })
    
    // Start the game
    fireEvent.click(screen.getByText('Start Game'))
    
    await waitFor(() => {
      expect(screen.getByText('End Game')).toBeInTheDocument()
    })
    
    // End the game
    fireEvent.click(screen.getByText('End Game'))
    
    await waitFor(() => {
      expect(screen.getByText('Game Complete!')).toBeInTheDocument()
    })
    
    expect(onGameComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        gameType: 'memory-match',
        score: expect.any(Number),
        level: expect.any(Number),
        duration: expect.any(Number),
        accuracy: expect.any(Number),
        timestamp: expect.any(Number),
        mistakes: expect.any(Number)
      })
    )
  })

  it('navigates back to menu when back button is clicked', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Back to Menu')).toBeInTheDocument()
    })
    
    fireEvent.click(screen.getByText('Back to Menu'))
    
    expect(mockNavigateToMenu).toHaveBeenCalled()
  })

  it('pauses game before navigating back to menu when game is active', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Start Game')).toBeInTheDocument()
    })
    
    // Start the game
    fireEvent.click(screen.getByText('Start Game'))
    
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument()
    })
    
    // Click back to menu
    fireEvent.click(screen.getByText('Back to Menu'))
    
    expect(mockNavigateToMenu).toHaveBeenCalled()
  })

  it('updates timer when game is active', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Start Game')).toBeInTheDocument()
    })
    
    // Start the game
    fireEvent.click(screen.getByText('Start Game'))
    
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument()
    })
    
    // Fast-forward time
    act(() => {
      vi.advanceTimersByTime(5000) // 5 seconds
    })
    
    await waitFor(() => {
      expect(screen.getByText('0:05')).toBeInTheDocument()
    })
  })

  it('renders children with game engine and state', async () => {
    const childrenSpy = vi.fn((_gameEngine, gameState) => (
      <div data-testid="game-content">
        Game Content - Active: {gameState.isActive.toString()}
      </div>
    ))
    
    render(<GameContainer {...defaultProps} children={childrenSpy} />)
    
    await waitFor(() => {
      expect(screen.getByTestId('game-content')).toBeInTheDocument()
    })
    
    expect(childrenSpy).toHaveBeenCalledWith(
      expect.any(Object), // GameEngine instance
      expect.objectContaining({
        gameType: 'memory-match',
        level: 1,
        score: 0,
        isActive: false,
        isComplete: false
      })
    )
  })

  it('handles game engine initialization errors', async () => {
    // Mock GameEngine constructor to throw an error
    const { GameEngine } = await import('../services/GameEngine')
    vi.mocked(GameEngine).mockImplementationOnce(() => {
      throw new Error('Failed to initialize game engine')
    })
    
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Game Error')).toBeInTheDocument()
      expect(screen.getByText('An error occurred: Failed to initialize game engine')).toBeInTheDocument()
    })
  })

  it('applies custom game configuration', async () => {
    const customConfig = {
      initialLevel: 5,
      maxLevel: 20,
      timePerItem: 2000
    }
    
    render(<GameContainer {...defaultProps} config={customConfig} />)
    
    await waitFor(() => {
      expect(screen.getByText('Memory Match')).toBeInTheDocument()
    })
    
    const { GameEngine } = await import('../services/GameEngine')
    expect(GameEngine).toHaveBeenCalledWith(
      'memory-match',
      expect.objectContaining(customConfig)
    )
  })

  it('displays game statistics correctly', async () => {
    render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Memory Match')).toBeInTheDocument()
    })
    
    // Check that all stat labels are present
    expect(screen.getByText('Score')).toBeInTheDocument()
    expect(screen.getByText('Level')).toBeInTheDocument()
    expect(screen.getByText('Time')).toBeInTheDocument()
    expect(screen.getByText('Mistakes')).toBeInTheDocument()
  })

  it('cleans up resources on unmount', async () => {
    const { unmount } = render(<GameContainer {...defaultProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Memory Match')).toBeInTheDocument()
    })
    
    unmount()
    
    // Verify cleanup was called
    const { GameEngine } = await import('../services/GameEngine')
    const mockInstance = vi.mocked(GameEngine).mock.results[0].value
    expect(mockInstance.destroy).toHaveBeenCalled()
  })
})