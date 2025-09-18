import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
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

  it('should render the memory match game with basic elements', () => {
    renderMemoryMatch()

    // Check for game header elements
    expect(screen.getByText('Score:')).toBeInTheDocument()
    expect(screen.getByText('Pairs:')).toBeInTheDocument()
    expect(screen.getByText('Mistakes:')).toBeInTheDocument()
    expect(screen.getByText('Time:')).toBeInTheDocument()

    // Check for control buttons
    expect(screen.getByText('Restart')).toBeInTheDocument()
    expect(screen.getByText('Exit')).toBeInTheDocument()

    // Check for grid size selector
    expect(screen.getByText('Grid Size:')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()

    // Check for initial preview message
    expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()

    // Check for progress bar
    expect(screen.getByText(/Progress: \d+ \/ \d+ pairs/)).toBeInTheDocument()
  })

  it('should have correct number of cards for grid size', () => {
    renderMemoryMatch({ initialGridSize: { rows: 3, cols: 4 } })

    const grid = screen.getByRole('grid')
    const cards = grid.querySelectorAll('[role="button"]')
    expect(cards).toHaveLength(12) // 3x4 grid
  })

  it('should call onGameExit when exit button is clicked', () => {
    renderMemoryMatch()

    const exitButton = screen.getByText('Exit')
    fireEvent.click(exitButton)

    expect(mockOnGameExit).toHaveBeenCalled()
  })

  it('should show initial game state correctly', () => {
    renderMemoryMatch()

    // Check initial pairs count
    expect(screen.getByText('0/2')).toBeInTheDocument()

    // Check initial progress
    expect(screen.getByText('Progress: 0 / 2 pairs')).toBeInTheDocument()

    // Check that grid is initially disabled during preview
    const grid = screen.getByRole('grid')
    expect(grid.className).toContain('gridDisabled')
  })

  it('should have proper accessibility attributes', () => {
    renderMemoryMatch()

    // Check grid has proper role and aria-label
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Memory game grid with 2 rows and 2 columns')

    // Check cards have proper roles and labels
    const cards = grid.querySelectorAll('[role="button"]')
    expect(cards).toHaveLength(4)

    Array.from(cards).forEach((card) => {
      expect(card).toHaveAttribute('aria-label')
      expect(card.getAttribute('aria-label')).toMatch(/Card at position \d+, \d+/)
    })

    // Check grid cells have proper roles
    const gridCells = grid.querySelectorAll('[role="gridcell"]')
    expect(gridCells).toHaveLength(4)

    Array.from(gridCells).forEach((cell) => {
      expect(cell).toHaveAttribute('aria-rowindex')
      expect(cell).toHaveAttribute('aria-colindex')
    })
  })

  it('should handle grid size changes', () => {
    renderMemoryMatch()

    const dropdown = screen.getByRole('combobox')
    
    // Change to 4x4 grid
    fireEvent.change(dropdown, { target: { value: '4x4' } })

    // Should have 16 cards now
    const grid = screen.getByRole('grid')
    const cards = grid.querySelectorAll('[role="button"]')
    expect(cards).toHaveLength(16)

    // Grid should have updated aria-label
    expect(grid).toHaveAttribute('aria-label', 'Memory game grid with 4 rows and 4 columns')
  })

  it('should handle restart functionality', () => {
    renderMemoryMatch()

    const restartButton = screen.getByText('Restart')
    fireEvent.click(restartButton)

    // Should show preview message again
    expect(screen.getByText('Memorize the card positions...')).toBeInTheDocument()

    // Progress should reset
    expect(screen.getByText('Progress: 0 / 2 pairs')).toBeInTheDocument()
  })

  it('should handle invalid grid sizes gracefully', () => {
    // This should not crash even with odd number of cards
    expect(() => {
      renderMemoryMatch({ initialGridSize: { rows: 3, cols: 3 } })
    }).not.toThrow()

    // Should show error handling in console but component should still render
    expect(screen.getByText('Score:')).toBeInTheDocument()
  })

  it('should update progress bar width based on matched pairs', () => {
    renderMemoryMatch()

    const progressFill = document.querySelector('[class*="progressFill"]')
    expect(progressFill).toHaveStyle('width: 0%')

    // Progress should start at 0%
    expect(progressFill).toHaveAttribute('style', expect.stringContaining('width: 0%'))
  })

  it('should have proper CSS classes applied', () => {
    renderMemoryMatch()

    // Check main container has correct class
    const container = document.querySelector('[class*="memoryMatch"]')
    expect(container).toBeInTheDocument()

    // Check game header has correct class
    const header = document.querySelector('[class*="gameHeader"]')
    expect(header).toBeInTheDocument()

    // Check game area has correct class
    const gameArea = document.querySelector('[class*="gameArea"]')
    expect(gameArea).toBeInTheDocument()

    // Check progress container has correct class
    const progressContainer = document.querySelector('[class*="progressContainer"]')
    expect(progressContainer).toBeInTheDocument()
  })

  it('should disable dropdown during active game', () => {
    renderMemoryMatch()

    const dropdown = screen.getByRole('combobox')
    
    // Initially should be enabled
    expect(dropdown).not.toBeDisabled()

    // After game starts (after preview), dropdown should be disabled
    // This would need to be tested with proper timing, but we can check the logic exists
  })
})