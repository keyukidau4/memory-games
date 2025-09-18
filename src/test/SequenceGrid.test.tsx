import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SequenceGrid } from '../components/SequenceGrid'

describe('SequenceGrid Component', () => {
  const defaultProps = {
    gridSize: { rows: 3, cols: 3 },
    onButtonClick: vi.fn()
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders grid with correct structure', () => {
    render(<SequenceGrid {...defaultProps} />)
    
    const gridElement = screen.getByRole('grid')
    expect(gridElement).toBeInTheDocument()
    expect(gridElement).toHaveAttribute('aria-label', 'Sequence memory game grid with 3 rows and 3 columns')
  })

  it('generates correct number of buttons based on grid size', () => {
    render(<SequenceGrid {...defaultProps} gridSize={{ rows: 2, cols: 3 }} />)
    
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(6) // 2 rows * 3 cols = 6 buttons
  })

  it('generates buttons with correct IDs and positions', () => {
    render(<SequenceGrid {...defaultProps} gridSize={{ rows: 2, cols: 2 }} />)
    
    // Check that buttons have correct aria-labels indicating their positions
    expect(screen.getByLabelText('Sequence button at position 0, 0')).toBeInTheDocument()
    expect(screen.getByLabelText('Sequence button at position 0, 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Sequence button at position 1, 0')).toBeInTheDocument()
    expect(screen.getByLabelText('Sequence button at position 1, 1')).toBeInTheDocument()
  })

  it('highlights correct button when highlightedButtonId is provided', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} highlightedButtonId="1-1" />
    )
    
    // Check that the highlighted button has the highlighted class
    const highlightedButton = container.querySelector('[class*="buttonHighlighted"]')
    expect(highlightedButton).toBeInTheDocument()
  })

  it('calls onButtonClick with correct button ID when button is clicked', () => {
    const mockOnButtonClick = vi.fn()
    render(
      <SequenceGrid 
        {...defaultProps} 
        onButtonClick={mockOnButtonClick}
        isInputPhase={true}
      />
    )
    
    const firstButton = screen.getByLabelText('Sequence button at position 0, 0')
    fireEvent.click(firstButton)
    
    expect(mockOnButtonClick).toHaveBeenCalledWith('0-0')
  })

  it('does not call onButtonClick when not in input phase', () => {
    const mockOnButtonClick = vi.fn()
    render(
      <SequenceGrid 
        {...defaultProps} 
        onButtonClick={mockOnButtonClick}
        isInputPhase={false}
      />
    )
    
    const firstButton = screen.getByLabelText('Sequence button at position 0, 0')
    fireEvent.click(firstButton)
    
    expect(mockOnButtonClick).not.toHaveBeenCalled()
  })

  it('does not call onButtonClick when disabled', () => {
    const mockOnButtonClick = vi.fn()
    render(
      <SequenceGrid 
        {...defaultProps} 
        onButtonClick={mockOnButtonClick}
        disabled={true}
        isInputPhase={true}
      />
    )
    
    const firstButton = screen.getByLabelText('Sequence button at position 0, 0')
    fireEvent.click(firstButton)
    
    expect(mockOnButtonClick).not.toHaveBeenCalled()
  })

  it('applies input phase class when isInputPhase is true', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} isInputPhase={true} />
    )
    
    const gridElement = container.querySelector('[class*="gridInputPhase"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies playback phase class when isInputPhase is false', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} isInputPhase={false} />
    )
    
    const gridElement = container.querySelector('[class*="gridPlaybackPhase"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies disabled class when disabled is true', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} disabled={true} />
    )
    
    const gridElement = container.querySelector('[class*="gridDisabled"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies correct grid size class', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} gridSize={{ rows: 4, cols: 4 }} />
    )
    
    const gridElement = container.querySelector('[class*="grid4x4"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('sets CSS custom properties for dynamic grid sizing', () => {
    render(<SequenceGrid {...defaultProps} gridSize={{ rows: 5, cols: 4 }} />)
    
    const gridElement = screen.getByRole('grid')
    expect(gridElement).toHaveStyle('--grid-rows: 5')
    expect(gridElement).toHaveStyle('--grid-cols: 4')
  })

  it('passes button size to all buttons', () => {
    const { container } = render(
      <SequenceGrid {...defaultProps} buttonSize="large" />
    )
    
    const largeButtons = container.querySelectorAll('[class*="buttonLarge"]')
    expect(largeButtons).toHaveLength(9) // 3x3 grid = 9 buttons
  })

  it('passes highlight duration to all buttons', () => {
    render(<SequenceGrid {...defaultProps} highlightDuration={1000} />)
    
    const buttons = screen.getAllByRole('button')
    buttons.forEach(button => {
      expect(button).toHaveStyle('--highlight-duration: 1000ms')
    })
  })

  it('handles different grid sizes correctly', () => {
    const testCases = [
      { rows: 2, cols: 3, expectedButtons: 6 },
      { rows: 4, cols: 4, expectedButtons: 16 },
      { rows: 1, cols: 5, expectedButtons: 5 },
      { rows: 5, cols: 1, expectedButtons: 5 }
    ]

    testCases.forEach(({ rows, cols, expectedButtons }) => {
      const { unmount } = render(
        <SequenceGrid {...defaultProps} gridSize={{ rows, cols }} />
      )
      
      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(expectedButtons)
      
      unmount()
    })
  })

  it('maintains button state correctly during highlight changes', () => {
    const { rerender, container } = render(
      <SequenceGrid {...defaultProps} highlightedButtonId="0-0" />
    )
    
    // Initially, first button should be highlighted
    let highlightedButtons = container.querySelectorAll('[class*="buttonHighlighted"]')
    expect(highlightedButtons).toHaveLength(1)
    
    // Change highlight to different button
    rerender(
      <SequenceGrid {...defaultProps} highlightedButtonId="1-1" />
    )
    
    // Should still have only one highlighted button, but different one
    highlightedButtons = container.querySelectorAll('[class*="buttonHighlighted"]')
    expect(highlightedButtons).toHaveLength(1)
    
    // Remove highlight
    rerender(
      <SequenceGrid {...defaultProps} highlightedButtonId={undefined} />
    )
    
    // Should have no highlighted buttons
    highlightedButtons = container.querySelectorAll('[class*="buttonHighlighted"]')
    expect(highlightedButtons).toHaveLength(0)
  })
})