import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SequenceButton } from '../components/SequenceButton'

describe('SequenceButton Component', () => {
  const defaultProps = {
    id: 'test-button-1',
    position: { row: 0, col: 0 },
    isHighlighted: false,
    isActive: true,
    onClick: vi.fn()
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders button with correct structure', () => {
    render(<SequenceButton {...defaultProps} />)
    
    const buttonElement = screen.getByRole('button')
    expect(buttonElement).toBeInTheDocument()
    expect(buttonElement).toHaveAttribute('aria-label', 'Sequence button at position 0, 0')
  })

  it('displays correct button number based on position', () => {
    render(<SequenceButton {...defaultProps} position={{ row: 1, col: 2 }} />)
    
    const buttonContent = screen.getByText('6') // row 1 * 3 + col 2 + 1 = 6
    expect(buttonContent).toBeInTheDocument()
  })

  it('calls onClick when button is clicked and active', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    fireEvent.click(buttonElement)
    
    expect(mockOnClick).toHaveBeenCalledWith('test-button-1')
  })

  it('does not call onClick when button is inactive', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} isActive={false} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    fireEvent.click(buttonElement)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('does not call onClick when button is disabled', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} disabled={true} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    fireEvent.click(buttonElement)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('is disabled when disabled prop is true', () => {
    render(<SequenceButton {...defaultProps} disabled={true} />)
    
    const buttonElement = screen.getByRole('button')
    expect(buttonElement).toBeDisabled()
  })

  it('is disabled when isActive is false', () => {
    render(<SequenceButton {...defaultProps} isActive={false} />)
    
    const buttonElement = screen.getByRole('button')
    expect(buttonElement).toBeDisabled()
  })

  it('applies highlighted class when isHighlighted is true', () => {
    const { container } = render(<SequenceButton {...defaultProps} isHighlighted={true} />)
    
    const buttonElement = container.querySelector('[class*="buttonHighlighted"]')
    expect(buttonElement).toBeInTheDocument()
  })

  it('applies inactive class when isActive is false', () => {
    const { container } = render(<SequenceButton {...defaultProps} isActive={false} />)
    
    const buttonElement = container.querySelector('[class*="buttonInactive"]')
    expect(buttonElement).toBeInTheDocument()
  })

  it('applies disabled class when disabled is true', () => {
    const { container } = render(<SequenceButton {...defaultProps} disabled={true} />)
    
    const buttonElement = container.querySelector('[class*="buttonDisabled"]')
    expect(buttonElement).toBeInTheDocument()
  })

  it('applies correct size class', () => {
    const { container } = render(<SequenceButton {...defaultProps} size="large" />)
    
    const buttonElement = container.querySelector('[class*="buttonLarge"]')
    expect(buttonElement).toBeInTheDocument()
  })

  it('sets custom highlight duration via CSS custom property', () => {
    render(<SequenceButton {...defaultProps} highlightDuration={1000} />)
    
    const buttonElement = screen.getByRole('button')
    expect(buttonElement).toHaveStyle('--highlight-duration: 1000ms')
  })

  it('uses default highlight duration when not specified', () => {
    render(<SequenceButton {...defaultProps} />)
    
    const buttonElement = screen.getByRole('button')
    expect(buttonElement).toHaveStyle('--highlight-duration: 600ms')
  })

  it('handles keyboard navigation correctly', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    
    // Should be focusable
    buttonElement.focus()
    expect(buttonElement).toHaveFocus()
    
    // Should respond to Enter key
    fireEvent.keyDown(buttonElement, { key: 'Enter' })
    expect(mockOnClick).toHaveBeenCalledWith('test-button-1')
    
    // Should respond to Space key
    fireEvent.keyDown(buttonElement, { key: ' ' })
    expect(mockOnClick).toHaveBeenCalledTimes(2)
  })

  it('does not respond to keyboard when disabled', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} disabled={true} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    fireEvent.keyDown(buttonElement, { key: 'Enter' })
    fireEvent.keyDown(buttonElement, { key: ' ' })
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('does not respond to keyboard when inactive', () => {
    const mockOnClick = vi.fn()
    render(<SequenceButton {...defaultProps} isActive={false} onClick={mockOnClick} />)
    
    const buttonElement = screen.getByRole('button')
    fireEvent.keyDown(buttonElement, { key: 'Enter' })
    fireEvent.keyDown(buttonElement, { key: ' ' })
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('calculates button number correctly for different positions', () => {
    // Test various positions to ensure correct calculation
    const testCases = [
      { position: { row: 0, col: 0 }, expected: '1' },
      { position: { row: 0, col: 1 }, expected: '2' },
      { position: { row: 0, col: 2 }, expected: '3' },
      { position: { row: 1, col: 0 }, expected: '4' },
      { position: { row: 1, col: 1 }, expected: '5' },
      { position: { row: 2, col: 2 }, expected: '9' }
    ]

    testCases.forEach(({ position, expected }) => {
      const { unmount } = render(
        <SequenceButton {...defaultProps} position={position} />
      )
      
      expect(screen.getByText(expected)).toBeInTheDocument()
      unmount()
    })
  })
})