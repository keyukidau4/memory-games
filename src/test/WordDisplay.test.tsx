import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { WordDisplay } from '../components/WordDisplay'
import type { WordItem } from '../types'

// Mock CSS modules
vi.mock('../styles/word-display.module.css', () => ({
  default: {
    wordDisplay: 'wordDisplay',
    displayMedium: 'displayMedium',
    animationNormal: 'animationNormal',
    layoutList: 'layoutList',
    displayAnimating: 'displayAnimating',
    displayHeader: 'displayHeader',
    displayTitle: 'displayTitle',
    progressBar: 'progressBar',
    progressFill: 'progressFill',
    wordsContainer: 'wordsContainer',
    wordItem: 'wordItem',
    wordText: 'wordText',
    wordCategory: 'wordCategory',
    displayFooter: 'displayFooter',
    wordCount: 'wordCount',
    timeRemaining: 'timeRemaining'
  }
}))

describe('WordDisplay', () => {
  const mockWords: WordItem[] = [
    { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
    { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
    { id: '3', word: 'tree', category: 'nature', difficulty: 1 }
  ]

  const defaultProps = {
    words: mockWords,
    displayTime: 3000,
    isVisible: true,
    onDisplayComplete: vi.fn()
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('renders words when visible', () => {
    render(<WordDisplay {...defaultProps} />)
    
    expect(screen.getByText('cat')).toBeInTheDocument()
    expect(screen.getByText('dog')).toBeInTheDocument()
    expect(screen.getByText('tree')).toBeInTheDocument()
  })

  it('displays word categories when provided', () => {
    render(<WordDisplay {...defaultProps} />)
    
    expect(screen.getAllByText('(animals)')).toHaveLength(2)
    expect(screen.getByText('(nature)')).toBeInTheDocument()
  })

  it('does not render when not visible', () => {
    render(<WordDisplay {...defaultProps} isVisible={false} />)
    
    expect(screen.queryByText('cat')).not.toBeInTheDocument()
  })

  it('does not render when words array is empty', () => {
    render(<WordDisplay {...defaultProps} words={[]} />)
    
    expect(screen.queryByText('Remember these words:')).not.toBeInTheDocument()
  })

  it('displays correct word count', () => {
    render(<WordDisplay {...defaultProps} />)
    
    expect(screen.getByText('3 words')).toBeInTheDocument()
  })

  it('displays singular word count for single word', () => {
    const singleWord = [mockWords[0]]
    render(<WordDisplay {...defaultProps} words={singleWord} />)
    
    expect(screen.getByText('1 word')).toBeInTheDocument()
  })

  it('calls onDisplayComplete after display time', async () => {
    const onDisplayComplete = vi.fn()
    render(<WordDisplay {...defaultProps} onDisplayComplete={onDisplayComplete} />)
    
    expect(onDisplayComplete).not.toHaveBeenCalled()
    
    vi.advanceTimersByTime(3000)
    
    expect(onDisplayComplete).toHaveBeenCalledTimes(1)
  })

  it('updates countdown timer correctly', async () => {
    render(<WordDisplay {...defaultProps} displayTime={2000} />)
    
    // Initial state should show 2 seconds
    expect(screen.getByText('2s remaining')).toBeInTheDocument()
    
    // After 1 second
    vi.advanceTimersByTime(1000)
    expect(screen.getByText('1s remaining')).toBeInTheDocument()
  })

  it('applies correct size classes', () => {
    const { container, rerender } = render(<WordDisplay {...defaultProps} size="small" />)
    expect(container.querySelector('.displaySmall')).toBeInTheDocument()
    
    rerender(<WordDisplay {...defaultProps} size="large" />)
    expect(container.querySelector('.displayLarge')).toBeInTheDocument()
  })

  it('applies correct animation speed classes', () => {
    const { container, rerender } = render(<WordDisplay {...defaultProps} animationSpeed="slow" />)
    expect(container.querySelector('.animationSlow')).toBeInTheDocument()
    
    rerender(<WordDisplay {...defaultProps} animationSpeed="fast" />)
    expect(container.querySelector('.animationFast')).toBeInTheDocument()
  })

  it('applies correct layout classes', () => {
    const { container, rerender } = render(<WordDisplay {...defaultProps} layout="list" />)
    expect(container.querySelector('.layoutList')).toBeInTheDocument()
    
    rerender(<WordDisplay {...defaultProps} layout="grid" />)
    expect(container.querySelector('.layoutGrid')).toBeInTheDocument()
  })

  it('shows progress bar that decreases over time', async () => {
    const { container } = render(<WordDisplay {...defaultProps} displayTime={1000} />)
    
    const progressFill = container.querySelector('.progressFill') as HTMLElement
    expect(progressFill).toBeInTheDocument()
    
    // Initially should be at 100%
    expect(progressFill.style.width).toBe('100%')
    
    // After half the time, should be around 50%
    vi.advanceTimersByTime(500)
    expect(progressFill.style.width).toBe('50%')
  })

  it('handles words without categories', () => {
    const wordsWithoutCategories: WordItem[] = [
      { id: '1', word: 'hello', difficulty: 1 },
      { id: '2', word: 'world', difficulty: 1 }
    ]
    
    render(<WordDisplay {...defaultProps} words={wordsWithoutCategories} />)
    
    expect(screen.getByText('hello')).toBeInTheDocument()
    expect(screen.getByText('world')).toBeInTheDocument()
    expect(screen.queryByText('(animals)')).not.toBeInTheDocument()
  })

  it('cleans up timers when component unmounts', () => {
    const { unmount } = render(<WordDisplay {...defaultProps} />)
    
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout')
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
    
    unmount()
    
    expect(clearTimeoutSpy).toHaveBeenCalled()
    expect(clearIntervalSpy).toHaveBeenCalled()
  })

  it('resets timer when words change', async () => {
    const onDisplayComplete = vi.fn()
    const { rerender } = render(
      <WordDisplay {...defaultProps} onDisplayComplete={onDisplayComplete} displayTime={1000} />
    )
    
    // Advance time partially
    vi.advanceTimersByTime(500)
    
    // Change words
    const newWords: WordItem[] = [
      { id: '4', word: 'new', difficulty: 1 }
    ]
    rerender(
      <WordDisplay {...defaultProps} words={newWords} onDisplayComplete={onDisplayComplete} displayTime={1000} />
    )
    
    // Should not have completed yet
    expect(onDisplayComplete).not.toHaveBeenCalled()
    
    // Complete the new timer
    vi.advanceTimersByTime(1000)
    expect(onDisplayComplete).toHaveBeenCalledTimes(1)
  })

  it('has proper accessibility attributes', () => {
    render(<WordDisplay {...defaultProps} />)
    
    const displayRegion = screen.getByRole('region', { name: 'Word list display' })
    expect(displayRegion).toBeInTheDocument()
  })

  it('applies animation delay to word items', () => {
    const { container } = render(<WordDisplay {...defaultProps} />)
    
    const wordItems = container.querySelectorAll('.wordItem')
    expect(wordItems).toHaveLength(3)
    
    // Check that each word item has an animation delay
    wordItems.forEach((item, index) => {
      const element = item as HTMLElement
      expect(element.style.animationDelay).toBe(`${index * 0.15}s`)
    })
  })
})