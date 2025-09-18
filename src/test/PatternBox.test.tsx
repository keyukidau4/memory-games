import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import PatternBox from '../components/PatternBox'

describe('PatternBox', () => {
  const defaultProps = {
    id: '0-0',
    position: { row: 0, col: 0 },
    isHighlighted: false,
    isActive: true,
    onClick: vi.fn(),
    disabled: false,
    size: 'medium' as const,
    highlightDuration: 600
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with correct aria-label', () => {
    render(<PatternBox {...defaultProps} />)
    
    const box = screen.getByRole('button')
    expect(box).toHaveAttribute('aria-label', 'Pattern box at position 0, 0')
  })

  it('calls onClick when clicked and active', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} />)
    
    const box = screen.getByRole('button')
    fireEvent.click(box)
    
    expect(mockOnClick).toHaveBeenCalledWith('0-0')
  })

  it('does not call onClick when disabled', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} disabled={true} />)
    
    const box = screen.getByRole('button')
    fireEvent.click(box)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('does not call onClick when inactive', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} isActive={false} />)
    
    const box = screen.getByRole('button')
    fireEvent.click(box)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('handles keyboard events correctly', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} />)
    
    const box = screen.getByRole('button')
    
    // Test Enter key
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(mockOnClick).toHaveBeenCalledWith('0-0')
    
    mockOnClick.mockClear()
    
    // Test Space key
    fireEvent.keyDown(box, { key: ' ' })
    expect(mockOnClick).toHaveBeenCalledWith('0-0')
  })

  it('does not handle keyboard events when disabled', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} disabled={true} />)
    
    const box = screen.getByRole('button')
    fireEvent.keyDown(box, { key: 'Enter' })
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('applies correct CSS classes for different states', () => {
    const { rerender } = render(<PatternBox {...defaultProps} />)
    
    let box = screen.getByRole('button')
    expect(box.className).toContain('patternBox')
    expect(box.className).toContain('boxMedium')
    expect(box.className).not.toContain('boxHighlighted')
    expect(box.className).not.toContain('boxInactive')
    expect(box.className).not.toContain('boxDisabled')
    
    // Test highlighted state
    rerender(<PatternBox {...defaultProps} isHighlighted={true} />)
    box = screen.getByRole('button')
    expect(box.className).toContain('boxHighlighted')
    
    // Test inactive state
    rerender(<PatternBox {...defaultProps} isActive={false} />)
    box = screen.getByRole('button')
    expect(box.className).toContain('boxInactive')
    
    // Test disabled state
    rerender(<PatternBox {...defaultProps} disabled={true} />)
    box = screen.getByRole('button')
    expect(box.className).toContain('boxDisabled')
  })

  it('applies correct size classes', () => {
    const { rerender } = render(<PatternBox {...defaultProps} size="small" />)
    
    let box = screen.getByRole('button')
    expect(box.className).toContain('boxSmall')
    
    rerender(<PatternBox {...defaultProps} size="medium" />)
    box = screen.getByRole('button')
    expect(box.className).toContain('boxMedium')
    
    rerender(<PatternBox {...defaultProps} size="large" />)
    box = screen.getByRole('button')
    expect(box.className).toContain('boxLarge')
  })

  it('sets custom CSS properties for highlight duration', () => {
    render(<PatternBox {...defaultProps} highlightDuration={800} />)
    
    const box = screen.getByRole('button')
    expect(box).toHaveStyle('--highlight-duration: 800ms')
  })

  it('is disabled when disabled prop is true', () => {
    render(<PatternBox {...defaultProps} disabled={true} />)
    
    const box = screen.getByRole('button')
    expect(box).toBeDisabled()
  })

  it('is disabled when isActive is false', () => {
    render(<PatternBox {...defaultProps} isActive={false} />)
    
    const box = screen.getByRole('button')
    expect(box).toBeDisabled()
  })

  it('contains the box indicator element', () => {
    render(<PatternBox {...defaultProps} />)
    
    const box = screen.getByRole('button')
    const indicator = box.querySelector('[class*="boxIndicator"]')
    expect(indicator).toBeInTheDocument()
  })

  it('handles different position values correctly', () => {
    render(<PatternBox {...defaultProps} position={{ row: 2, col: 3 }} />)
    
    const box = screen.getByRole('button')
    expect(box).toHaveAttribute('aria-label', 'Pattern box at position 2, 3')
  })

  it('ignores other keyboard keys', () => {
    const mockOnClick = vi.fn()
    render(<PatternBox {...defaultProps} onClick={mockOnClick} />)
    
    const box = screen.getByRole('button')
    fireEvent.keyDown(box, { key: 'Tab' })
    fireEvent.keyDown(box, { key: 'Escape' })
    fireEvent.keyDown(box, { key: 'a' })
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('prevents default behavior on valid keyboard events', () => {
    render(<PatternBox {...defaultProps} />)
    
    const box = screen.getByRole('button')
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    const spaceEvent = new KeyboardEvent('keydown', { key: ' ', bubbles: true })
    
    const preventDefaultSpy = vi.spyOn(enterEvent, 'preventDefault')
    const preventDefaultSpy2 = vi.spyOn(spaceEvent, 'preventDefault')
    
    fireEvent(box, enterEvent)
    fireEvent(box, spaceEvent)
    
    expect(preventDefaultSpy).toHaveBeenCalled()
    expect(preventDefaultSpy2).toHaveBeenCalled()
  })
})