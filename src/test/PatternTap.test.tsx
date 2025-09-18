import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import PatternTap from '../components/PatternTap'

// Mock CSS modules
vi.mock('../styles/pattern-tap.module.css', () => ({
  default: {
    patternTap: 'patternTap',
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
    progressContainer: 'progressContainer',
    progressLabel: 'progressLabel',
    progressBar: 'progressBar',
    progressFill: 'progressFill',
    debugInfo: 'debugInfo'
  }
}))

describe('PatternTap', () => {
  const mockOnGameComplete = vi.fn()
  const mockOnGameExit = vi.fn()
  
  const defaultProps = {
    onGameComplete: mockOnGameComplete,
    onGameExit: mockOnGameExit,
    initialGridSize: { rows: 3, cols: 3 }
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with initial game state', () => {
    render(<PatternTap {...defaultProps} />)
    
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Pattern:')).toBeInTheDocument()
    expect(screen.getByText('Restart')).toBeInTheDocument()
    expect(screen.getByText('Exit')).toBeInTheDocument()
    expect(screen.getByText('Grid Size:')).toBeInTheDocument()
  })

  it('renders pattern grid with correct size', () => {
    render(<PatternTap {...defaultProps} />)
    
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Pattern tap game grid with 3 rows and 3 columns')
    
    // Should have 9 boxes for 3x3 grid
    const boxes = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Pattern box')
    )
    expect(boxes).toHaveLength(9)
  })

  it('handles exit button click', () => {
    render(<PatternTap {...defaultProps} />)
    
    const exitButton = screen.getByText('Exit')
    fireEvent.click(exitButton)
    
    expect(mockOnGameExit).toHaveBeenCalled()
  })

  it('displays grid size selector with correct options', () => {
    render(<PatternTap {...defaultProps} />)
    
    const selector = screen.getByDisplayValue('3x3 (Easy)')
    expect(selector).toBeInTheDocument()
    
    // Check that all options are present
    expect(screen.getByText('3x3 (Easy)')).toBeInTheDocument()
    expect(screen.getByText('4x4 (Medium)')).toBeInTheDocument()
    expect(screen.getByText('2x4 (Challenge)')).toBeInTheDocument()
  })

  it('handles different initial grid sizes', () => {
    // Test 4x4 grid
    const { unmount } = render(<PatternTap {...defaultProps} initialGridSize={{ rows: 4, cols: 4 }} />)
    
    expect(screen.getByDisplayValue('4x4 (Medium)')).toBeInTheDocument()
    
    // Should have 16 boxes for 4x4 grid
    let boxes = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Pattern box')
    )
    expect(boxes).toHaveLength(16)
    
    unmount()
    
    // Test 2x4 grid in a new render
    render(<PatternTap {...defaultProps} initialGridSize={{ rows: 2, cols: 4 }} />)
    
    // Check that the grid has the correct aria-label
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Pattern tap game grid with 2 rows and 4 columns')
    
    // Should have 8 boxes for 2x4 grid
    boxes = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Pattern box')
    )
    expect(boxes).toHaveLength(8)
  })

  it('displays game statistics', () => {
    render(<PatternTap {...defaultProps} />)
    
    // Check that stat labels and initial values are displayed
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Pattern:')).toBeInTheDocument()
    
    // Check initial values
    const statValues = screen.getAllByText('1')
    expect(statValues.length).toBeGreaterThan(0) // Level starts at 1
    
    const scoreValue = screen.getAllByText('0')
    expect(scoreValue.length).toBeGreaterThan(0) // Score starts at 0
  })

  it('renders pattern boxes with correct accessibility labels', () => {
    render(<PatternTap {...defaultProps} />)
    
    const boxes = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Pattern box')
    )
    
    // Check that boxes have correct position labels
    expect(boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 0, 0')
    )).toBeInTheDocument()
    
    expect(boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 1, 1')
    )).toBeInTheDocument()
    
    expect(boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 2, 2')
    )).toBeInTheDocument()
  })

  it('has proper ARIA attributes for accessibility', () => {
    render(<PatternTap {...defaultProps} />)
    
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label')
    
    const boxes = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Pattern box')
    )
    
    boxes.forEach(box => {
      expect(box).toHaveAttribute('aria-label')
    })
  })

  it('renders control buttons', () => {
    render(<PatternTap {...defaultProps} />)
    
    const restartButton = screen.getByText('Restart')
    const exitButton = screen.getByText('Exit')
    
    expect(restartButton).toBeInTheDocument()
    expect(exitButton).toBeInTheDocument()
    expect(restartButton).toBeEnabled()
    expect(exitButton).toBeEnabled()
  })
})