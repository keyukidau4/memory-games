import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import PatternGrid from '../components/PatternGrid'

describe('PatternGrid', () => {
  const defaultProps = {
    gridSize: { rows: 3, cols: 3 },
    highlightedBoxId: undefined,
    onBoxClick: vi.fn(),
    disabled: false,
    isInputPhase: false,
    boxSize: 'medium' as const,
    highlightDuration: 600
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with correct aria-label', () => {
    render(<PatternGrid {...defaultProps} />)
    
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Pattern tap game grid with 3 rows and 3 columns')
  })

  it('generates correct number of boxes for 3x3 grid', () => {
    render(<PatternGrid {...defaultProps} />)
    
    const boxes = screen.getAllByRole('button')
    expect(boxes).toHaveLength(9)
  })

  it('generates correct number of boxes for 4x4 grid', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 4, cols: 4 }} />)
    
    const boxes = screen.getAllByRole('button')
    expect(boxes).toHaveLength(16)
  })

  it('generates correct number of boxes for 2x3 grid', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 2, cols: 3 }} />)
    
    const boxes = screen.getAllByRole('button')
    expect(boxes).toHaveLength(6)
  })

  it('passes correct props to PatternBox components', () => {
    render(
      <PatternGrid 
        {...defaultProps} 
        highlightedBoxId="1-1"
        isInputPhase={true}
        disabled={false}
        boxSize="large"
        highlightDuration={800}
      />
    )
    
    const boxes = screen.getAllByRole('button')
    
    // Check that boxes are not disabled when grid is not disabled and is in input phase
    boxes.forEach(box => {
      expect(box).not.toBeDisabled()
    })
    
    // Check that the highlighted box has the correct class
    const highlightedBox = boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 1, 1')
    )
    expect(highlightedBox?.className).toContain('boxHighlighted')
  })

  it('calls onBoxClick when a box is clicked', () => {
    const mockOnBoxClick = vi.fn()
    render(<PatternGrid {...defaultProps} onBoxClick={mockOnBoxClick} isInputPhase={true} />)
    
    const boxes = screen.getAllByRole('button')
    fireEvent.click(boxes[0])
    
    expect(mockOnBoxClick).toHaveBeenCalledWith('0-0')
  })

  it('applies correct CSS classes for different states', () => {
    const { rerender } = render(<PatternGrid {...defaultProps} />)
    
    let grid = screen.getByRole('grid')
    expect(grid.className).toContain('patternGrid')
    expect(grid.className).toContain('grid3x3')
    expect(grid.className).toContain('gridPlaybackPhase')
    expect(grid.className).not.toContain('gridDisabled')
    expect(grid.className).not.toContain('gridInputPhase')
    
    // Test input phase
    rerender(<PatternGrid {...defaultProps} isInputPhase={true} />)
    grid = screen.getByRole('grid')
    expect(grid.className).toContain('gridInputPhase')
    expect(grid.className).not.toContain('gridPlaybackPhase')
    
    // Test disabled state
    rerender(<PatternGrid {...defaultProps} disabled={true} />)
    grid = screen.getByRole('grid')
    expect(grid.className).toContain('gridDisabled')
  })

  it('applies correct grid size classes', () => {
    const { rerender } = render(<PatternGrid {...defaultProps} gridSize={{ rows: 3, cols: 3 }} />)
    
    let grid = screen.getByRole('grid')
    expect(grid.className).toContain('grid3x3')
    
    rerender(<PatternGrid {...defaultProps} gridSize={{ rows: 4, cols: 4 }} />)
    grid = screen.getByRole('grid')
    expect(grid.className).toContain('grid4x4')
    
    rerender(<PatternGrid {...defaultProps} gridSize={{ rows: 5, cols: 5 }} />)
    grid = screen.getByRole('grid')
    expect(grid.className).toContain('grid5x5')
    
    rerender(<PatternGrid {...defaultProps} gridSize={{ rows: 2, cols: 3 }} />)
    grid = screen.getByRole('grid')
    expect(grid.className).toContain('grid2x3')
  })

  it('sets CSS custom properties for grid dimensions', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 4, cols: 5 }} />)
    
    const grid = screen.getByRole('grid')
    expect(grid).toHaveStyle('--grid-rows: 4')
    expect(grid).toHaveStyle('--grid-cols: 5')
  })

  it('generates boxes with correct IDs and positions', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 2, cols: 2 }} />)
    
    const boxes = screen.getAllByRole('button')
    
    expect(boxes[0]).toHaveAttribute('aria-label', 'Pattern box at position 0, 0')
    expect(boxes[1]).toHaveAttribute('aria-label', 'Pattern box at position 0, 1')
    expect(boxes[2]).toHaveAttribute('aria-label', 'Pattern box at position 1, 0')
    expect(boxes[3]).toHaveAttribute('aria-label', 'Pattern box at position 1, 1')
  })

  it('highlights the correct box when highlightedBoxId is set', () => {
    render(<PatternGrid {...defaultProps} highlightedBoxId="1-2" />)
    
    const boxes = screen.getAllByRole('button')
    const highlightedBox = boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 1, 2')
    )
    const nonHighlightedBox = boxes.find(box => 
      box.getAttribute('aria-label')?.includes('position 0, 0')
    )
    
    expect(highlightedBox?.className).toContain('boxHighlighted')
    expect(nonHighlightedBox?.className).not.toContain('boxHighlighted')
  })

  it('disables all boxes when disabled prop is true', () => {
    render(<PatternGrid {...defaultProps} disabled={true} isInputPhase={true} />)
    
    const boxes = screen.getAllByRole('button')
    boxes.forEach(box => {
      expect(box).toBeDisabled()
    })
  })

  it('makes boxes inactive when not in input phase', () => {
    render(<PatternGrid {...defaultProps} isInputPhase={false} />)
    
    const boxes = screen.getAllByRole('button')
    boxes.forEach(box => {
      expect(box).toBeDisabled()
      expect(box.className).toContain('boxInactive')
    })
  })

  it('passes through boxSize prop to PatternBox components', () => {
    render(<PatternGrid {...defaultProps} boxSize="small" />)
    
    const boxes = screen.getAllByRole('button')
    boxes.forEach(box => {
      expect(box.className).toContain('boxSmall')
    })
  })

  it('passes through highlightDuration prop to PatternBox components', () => {
    render(<PatternGrid {...defaultProps} highlightDuration={1000} />)
    
    const boxes = screen.getAllByRole('button')
    boxes.forEach(box => {
      expect(box).toHaveStyle('--highlight-duration: 1000ms')
    })
  })

  it('updates aria-label when grid size changes', () => {
    const { rerender } = render(<PatternGrid {...defaultProps} gridSize={{ rows: 3, cols: 3 }} />)
    
    let grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Pattern tap game grid with 3 rows and 3 columns')
    
    rerender(<PatternGrid {...defaultProps} gridSize={{ rows: 5, cols: 4 }} />)
    grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-label', 'Pattern tap game grid with 5 rows and 4 columns')
  })

  it('handles edge case of 1x1 grid', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 1, cols: 1 }} />)
    
    const boxes = screen.getAllByRole('button')
    expect(boxes).toHaveLength(1)
    expect(boxes[0]).toHaveAttribute('aria-label', 'Pattern box at position 0, 0')
  })

  it('handles large grid sizes', () => {
    render(<PatternGrid {...defaultProps} gridSize={{ rows: 6, cols: 6 }} />)
    
    const boxes = screen.getAllByRole('button')
    expect(boxes).toHaveLength(36)
  })
})