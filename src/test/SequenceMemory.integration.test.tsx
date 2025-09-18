import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import SequenceMemory from '../components/SequenceMemory'
import type { GameResult } from '../types'

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage })

describe('SequenceMemory Integration Tests', () => {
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

  const renderSequenceMemory = (props = {}) => {
    return render(
      <SequenceMemory
        onGameComplete={mockOnGameComplete}
        onGameExit={mockOnGameExit}
        initialGridSize={{ rows: 3, cols: 3 }}
        {...props}
      />
    )
  }

  it('should render the sequence memory game with basic elements', () => {
    renderSequenceMemory()

    // Check for game header elements
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Sequence:')).toBeInTheDocument()

    // Check for control buttons
    expect(screen.getByText('Restart')).toBeInTheDocument()
    expect(screen.getByText('Exit')).toBeInTheDocument()

    // Check for grid size selector
    expect(screen.getByText('Grid Size:')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()

    // Check for initial status message (could be different based on timing)
    expect(screen.getByText(/Get ready to start!|Preparing next sequence.../)).toBeInTheDocument()
  })

  it('should have correct number of buttons for grid size', () => {
    renderSequenceMemory({ initialGridSize: { rows: 3, cols: 3 } })

    const grid = screen.getByRole('grid')
    const buttons = grid.querySelectorAll('button')
    expect(buttons).toHaveLength(9) // 3x3 grid
  })

  it('should call onGameExit when exit button is clicked', () => {
    renderSequenceMemory()

    const exitButton = screen.getByText('Exit')
    fireEvent.click(exitButton)

    expect(mockOnGameExit).toHaveBeenCalled()
  })

  it('should show initial game state correctly', () => {
    renderSequenceMemory()

    // Check initial level (look for it specifically in the stats area)
    const levelStats = screen.getByText('Level:').parentElement
    expect(levelStats).toHaveTextContent('1')

    // Check initial score (look for it specifically in the stats area)
    const scoreStats = screen.getByText('Score:').parentElement
    expect(scoreStats).toHaveTextContent('0')

    // Check that grid is initially in playback phase (not input phase)
    const grid = screen.getByRole('grid')
    expect(grid.className).toContain('gridPlaybackPhase')
  })

  it('should have proper accessibility attributes', () => {
    renderSequenceMemory()

    // Check grid has proper role and aria-label
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Sequence memory game grid with 3 rows and 3 columns')

    // Check buttons have proper roles and labels
    const buttons = grid.querySelectorAll('button')
    expect(buttons).toHaveLength(9)

    Array.from(buttons).forEach((button) => {
      expect(button).toHaveAttribute('aria-label')
      expect(button.getAttribute('aria-label')).toMatch(/Sequence button at position \d+, \d+/)
    })
  })

  it('should handle grid size changes', () => {
    renderSequenceMemory()

    const dropdown = screen.getByRole('combobox')
    
    // Change to 4x4 grid
    fireEvent.change(dropdown, { target: { value: '4x4' } })

    // Should have 16 buttons now
    const grid = screen.getByRole('grid')
    const buttons = grid.querySelectorAll('button')
    expect(buttons).toHaveLength(16)

    // Grid should have updated aria-label
    expect(grid).toHaveAttribute('aria-label', 'Sequence memory game grid with 4 rows and 4 columns')
  })

  it('should handle restart functionality', () => {
    renderSequenceMemory()

    const restartButton = screen.getByText('Restart')
    fireEvent.click(restartButton)

    // Should show initial message again (could be different based on timing)
    expect(screen.getByText(/Get ready to start!|Preparing next sequence.../)).toBeInTheDocument()

    // Level should reset to 1
    const levelStats = screen.getByText('Level:').parentElement
    expect(levelStats).toHaveTextContent('1')

    // Score should reset to 0
    const scoreStats = screen.getByText('Score:').parentElement
    expect(scoreStats).toHaveTextContent('0')
  })

  it('should have sequence buttons that start disabled', () => {
    renderSequenceMemory()

    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Sequence button')
    )

    // All sequence buttons should start disabled
    buttons.forEach(button => {
      expect(button).toBeDisabled()
    })
  })

  it('should show correct button numbers', () => {
    renderSequenceMemory()

    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Sequence button')
    )

    // Should have 9 buttons for 3x3 grid
    expect(buttons).toHaveLength(9)

    // Check that buttons have correct numbers (1-9)
    const buttonTexts = buttons.map(btn => btn.textContent).sort()
    expect(buttonTexts).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
  })

  it('should have proper CSS classes applied', () => {
    renderSequenceMemory()

    // Check main container has correct class
    const container = document.querySelector('[class*="sequenceMemory"]')
    expect(container).toBeInTheDocument()

    // Check game header has correct class
    const header = document.querySelector('[class*="gameHeader"]')
    expect(header).toBeInTheDocument()

    // Check game area has correct class
    const gameArea = document.querySelector('[class*="gameArea"]')
    expect(gameArea).toBeInTheDocument()

    // Check game message has correct class
    const gameMessage = document.querySelector('[class*="gameMessage"]')
    expect(gameMessage).toBeInTheDocument()
  })

  it('should have grid size dropdown initially enabled', () => {
    renderSequenceMemory()

    const dropdown = screen.getByRole('combobox')
    
    // Initially should be enabled (before game starts)
    expect(dropdown).not.toBeDisabled()
  })

  it('should show sequence length in stats', () => {
    renderSequenceMemory()

    // Should show sequence length in the stats area
    const sequenceStats = screen.getByText('Sequence:').parentElement
    expect(sequenceStats).toBeInTheDocument()
  })

  it('should have proper button attributes for accessibility', () => {
    renderSequenceMemory()

    const buttons = screen.getAllByRole('button').filter(btn => 
      btn.getAttribute('aria-label')?.includes('Sequence button')
    )

    if (buttons.length > 0) {
      const firstButton = buttons[0]
      
      // Button should have proper aria-label
      expect(firstButton).toHaveAttribute('aria-label')
      
      // Button should be a proper button element
      expect(firstButton.tagName).toBe('BUTTON')
    }
  })

  it('should show different grid size options', () => {
    renderSequenceMemory()

    const dropdown = screen.getByRole('combobox')
    const options = dropdown.querySelectorAll('option')

    expect(options).toHaveLength(3)
    expect(options[0]).toHaveTextContent('3x3 (Easy)')
    expect(options[1]).toHaveTextContent('4x4 (Medium)')
    expect(options[2]).toHaveTextContent('5x5 (Hard)')
  })

  it('should maintain game state consistency', () => {
    renderSequenceMemory()

    // Check that initial state is consistent
    expect(screen.getByText('Level:')).toBeInTheDocument()
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Sequence:')).toBeInTheDocument()

    // Check that stats show proper initial values
    const levelStats = screen.getByText('Level:').parentElement
    expect(levelStats).toHaveTextContent('1')

    const scoreStats = screen.getByText('Score:').parentElement
    expect(scoreStats).toHaveTextContent('0')
  })
})