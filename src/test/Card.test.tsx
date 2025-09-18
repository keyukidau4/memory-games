import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Card } from '../components/Card'
import type { Card as CardType } from '../types/games'

// Mock card data
const mockCard: CardType = {
  id: 'test-card-1',
  imageId: 'image_cat',
  isFlipped: false,
  isMatched: false,
  position: { row: 0, col: 0 }
}

const mockFlippedCard: CardType = {
  ...mockCard,
  id: 'test-card-2',
  isFlipped: true
}

const mockMatchedCard: CardType = {
  ...mockCard,
  id: 'test-card-3',
  isFlipped: true,
  isMatched: true
}

describe('Card Component', () => {
  it('renders card with correct structure', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    expect(cardElement).toBeInTheDocument()
    expect(cardElement).toHaveAttribute('aria-label', 'Card at position 0, 0')
  })

  it('shows card back when not flipped', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardBack = screen.getByText('?')
    expect(cardBack).toBeInTheDocument()
  })

  it('shows card front when flipped', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockFlippedCard} onClick={mockOnClick} />)
    
    const cardImage = screen.getByAltText('image_cat')
    expect(cardImage).toBeInTheDocument()
    expect(cardImage).toHaveAttribute('src', '/images/image_cat.png')
  })

  it('calls onClick when card is clicked', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.click(cardElement)
    
    expect(mockOnClick).toHaveBeenCalledWith(mockCard)
  })

  it('calls onClick when Enter key is pressed', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.keyDown(cardElement, { key: 'Enter' })
    
    expect(mockOnClick).toHaveBeenCalledWith(mockCard)
  })

  it('calls onClick when Space key is pressed', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.keyDown(cardElement, { key: ' ' })
    
    expect(mockOnClick).toHaveBeenCalledWith(mockCard)
  })

  it('does not call onClick when card is already flipped', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockFlippedCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.click(cardElement)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('does not call onClick when card is matched', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockMatchedCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.click(cardElement)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('does not call onClick when disabled', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} disabled={true} />)
    
    const cardElement = screen.getByRole('button')
    fireEvent.click(cardElement)
    
    expect(mockOnClick).not.toHaveBeenCalled()
  })

  it('has correct tabIndex when disabled', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} disabled={true} />)
    
    const cardElement = screen.getByRole('button')
    expect(cardElement).toHaveAttribute('tabIndex', '-1')
  })

  it('has correct tabIndex when enabled', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    expect(cardElement).toHaveAttribute('tabIndex', '0')
  })

  it('applies correct size class', () => {
    const mockOnClick = vi.fn()
    const { container } = render(<Card card={mockCard} onClick={mockOnClick} size="large" />)
    
    // Check if the card has the large size class applied
    const cardElement = container.querySelector('[class*="cardLarge"]')
    expect(cardElement).toBeInTheDocument()
  })

  it('shows correct aria-label for flipped card', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockFlippedCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    expect(cardElement).toHaveAttribute('aria-label', 'Card at position 0, 0, showing image_cat')
  })

  it('prevents default on keyboard events', () => {
    const mockOnClick = vi.fn()
    render(<Card card={mockCard} onClick={mockOnClick} />)
    
    const cardElement = screen.getByRole('button')
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    
    cardElement.dispatchEvent(event)
    
    expect(preventDefaultSpy).toHaveBeenCalled()
  })
})