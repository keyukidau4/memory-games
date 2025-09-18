import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryGrid } from '../components/MemoryGrid'
import type { Card } from '../types/games'

// Mock card data
const mockCards: Card[] = [
  {
    id: 'card-1',
    imageId: 'image_cat',
    isFlipped: false,
    isMatched: false,
    position: { row: 0, col: 0 }
  },
  {
    id: 'card-2',
    imageId: 'image_dog',
    isFlipped: false,
    isMatched: false,
    position: { row: 0, col: 1 }
  },
  {
    id: 'card-3',
    imageId: 'image_cat',
    isFlipped: true,
    isMatched: false,
    position: { row: 1, col: 0 }
  },
  {
    id: 'card-4',
    imageId: 'image_dog',
    isFlipped: false,
    isMatched: true,
    position: { row: 1, col: 1 }
  }
]

describe('MemoryGrid Component', () => {
  it('renders grid with correct structure', () => {
    const mockOnCardClick = vi.fn()
    render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const gridElement = screen.getByRole('grid')
    expect(gridElement).toBeInTheDocument()
    expect(gridElement).toHaveAttribute('aria-label', 'Memory game grid with 2 rows and 2 columns')
  })

  it('renders all cards', () => {
    const mockOnCardClick = vi.fn()
    render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const cardElements = screen.getAllByRole('button')
    expect(cardElements).toHaveLength(4)
  })

  it('applies correct grid template columns and rows', () => {
    const mockOnCardClick = vi.fn()
    const { container } = render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const gridElement = container.querySelector('[class*="memoryGrid"]')
    expect(gridElement).toHaveStyle({
      gridTemplateColumns: 'repeat(2, 1fr)',
      gridTemplateRows: 'repeat(2, 1fr)'
    })
  })

  it('applies correct grid template for different sizes', () => {
    const mockOnCardClick = vi.fn()
    const { container } = render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 3, cols: 4 }}
      />
    )
    
    const gridElement = container.querySelector('[class*="memoryGrid"]')
    expect(gridElement).toHaveStyle({
      gridTemplateColumns: 'repeat(4, 1fr)',
      gridTemplateRows: 'repeat(3, 1fr)'
    })
  })

  it('renders grid cells with correct attributes', () => {
    const mockOnCardClick = vi.fn()
    render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const gridCells = screen.getAllByRole('gridcell')
    expect(gridCells).toHaveLength(4)
    
    // Check first cell attributes
    expect(gridCells[0]).toHaveAttribute('aria-rowindex', '1')
    expect(gridCells[0]).toHaveAttribute('aria-colindex', '1')
    
    // Check last cell attributes
    expect(gridCells[3]).toHaveAttribute('aria-rowindex', '2')
    expect(gridCells[3]).toHaveAttribute('aria-colindex', '2')
  })

  it('passes card click events to parent', () => {
    const mockOnCardClick = vi.fn()
    render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const firstCard = screen.getAllByRole('button')[0]
    fireEvent.click(firstCard)
    
    expect(mockOnCardClick).toHaveBeenCalledWith(mockCards[0])
  })

  it('applies disabled state to grid', () => {
    const mockOnCardClick = vi.fn()
    const { container } = render(
      <MemoryGrid
        cards={mockCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
        disabled={true}
      />
    )
    
    const gridElement = container.querySelector('[class*="gridDisabled"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies correct grid size class for small grids', () => {
    const mockOnCardClick = vi.fn()
    const { container } = render(
      <MemoryGrid
        cards={mockCards.slice(0, 4)}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const gridElement = container.querySelector('[class*="gridSmall"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies correct grid size class for medium grids', () => {
    const mockOnCardClick = vi.fn()
    const mediumCards = Array.from({ length: 20 }, (_, i) => ({
      id: `card-${i}`,
      imageId: `image_${i}`,
      isFlipped: false,
      isMatched: false,
      position: { row: Math.floor(i / 5), col: i % 5 }
    }))
    
    const { container } = render(
      <MemoryGrid
        cards={mediumCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 4, cols: 5 }}
      />
    )
    
    const gridElement = container.querySelector('[class*="gridMedium"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('applies correct grid size class for large grids', () => {
    const mockOnCardClick = vi.fn()
    const largeCards = Array.from({ length: 40 }, (_, i) => ({
      id: `card-${i}`,
      imageId: `image_${i}`,
      isFlipped: false,
      isMatched: false,
      position: { row: Math.floor(i / 8), col: i % 8 }
    }))
    
    const { container } = render(
      <MemoryGrid
        cards={largeCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 5, cols: 8 }}
      />
    )
    
    const gridElement = container.querySelector('[class*="gridLarge"]')
    expect(gridElement).toBeInTheDocument()
  })

  it('passes correct card size to Card components based on grid size', () => {
    const mockOnCardClick = vi.fn()
    
    // Test small card size for large grids (>36 cards)
    const largeGridCards = Array.from({ length: 40 }, (_, i) => ({
      id: `card-${i}`,
      imageId: `image_${i % 10}`,
      isFlipped: false,
      isMatched: false,
      position: { row: Math.floor(i / 8), col: i % 8 }
    }))
    
    const { container } = render(
      <MemoryGrid
        cards={largeGridCards}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 5, cols: 8 }}
      />
    )
    
    // Check that small card size is applied
    const smallCards = container.querySelectorAll('[class*="cardSmall"]')
    expect(smallCards.length).toBeGreaterThan(0)
  })

  it('handles empty cards array', () => {
    const mockOnCardClick = vi.fn()
    render(
      <MemoryGrid
        cards={[]}
        onCardClick={mockOnCardClick}
        gridSize={{ rows: 2, cols: 2 }}
      />
    )
    
    const gridElement = screen.getByRole('grid')
    expect(gridElement).toBeInTheDocument()
    
    const cardElements = screen.queryAllByRole('button')
    expect(cardElements).toHaveLength(0)
  })
})