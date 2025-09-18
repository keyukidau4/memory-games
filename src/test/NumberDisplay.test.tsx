import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import NumberDisplay from '../components/NumberDisplay'

// Mock CSS modules
vi.mock('../styles/number-display.module.css', () => ({
  default: {
    numberDisplay: 'numberDisplay',
    displayMedium: 'displayMedium',
    displaySmall: 'displaySmall',
    displayLarge: 'displayLarge',
    animationNormal: 'animationNormal',
    animationSlow: 'animationSlow',
    animationFast: 'animationFast',
    displayAnimating: 'displayAnimating',
    displayHeader: 'displayHeader',
    displayTitle: 'displayTitle',
    progressBar: 'progressBar',
    progressFill: 'progressFill',
    numbersContainer: 'numbersContainer',
    numberItem: 'numberItem',
    displayFooter: 'displayFooter',
    timeRemaining: 'timeRemaining'
  }
}))

describe('NumberDisplay', () => {
  const mockOnDisplayComplete = vi.fn()
  
  const defaultProps = {
    numbers: [1, 2, 3, 4, 5],
    displayTime: 3000,
    isVisible: true,
    onDisplayComplete: mockOnDisplayComplete
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders correctly when visible', () => {
    render(<NumberDisplay {...defaultProps} />)
    
    expect(screen.getByRole('region', { name: /number sequence display/i })).toBeInTheDocument()
    expect(screen.getByText('Remember these numbers:')).toBeInTheDocument()
    
    // Check all numbers are displayed
    defaultProps.numbers.forEach(number => {
      expect(screen.getByText(number.toString())).toBeInTheDocument()
    })
  })

  it('does not render when not visible', () => {
    render(<NumberDisplay {...defaultProps} isVisible={false} />)
    
    expect(screen.queryByRole('region', { name: /number sequence display/i })).not.toBeInTheDocument()
  })

  it('does not render when numbers array is empty', () => {
    render(<NumberDisplay {...defaultProps} numbers={[]} />)
    
    expect(screen.queryByRole('region', { name: /number sequence display/i })).not.toBeInTheDocument()
  })

  it('shows initial countdown timer', () => {
    render(<NumberDisplay {...defaultProps} displayTime={5000} />)
    
    expect(screen.getByText(/\d+s remaining/)).toBeInTheDocument()
  })

  it('shows progress bar', () => {
    render(<NumberDisplay {...defaultProps} displayTime={2000} />)
    
    const progressFill = document.querySelector('.progressFill')
    expect(progressFill).toBeInTheDocument()
    expect(progressFill).toHaveStyle({ width: '100%' })
  })

  it('applies correct size classes', () => {
    const { rerender } = render(<NumberDisplay {...defaultProps} size="small" />)
    expect(document.querySelector('.displaySmall')).toBeInTheDocument()
    
    rerender(<NumberDisplay {...defaultProps} size="large" />)
    expect(document.querySelector('.displayLarge')).toBeInTheDocument()
  })

  it('applies correct animation speed classes', () => {
    const { rerender } = render(<NumberDisplay {...defaultProps} animationSpeed="slow" />)
    expect(document.querySelector('.animationSlow')).toBeInTheDocument()
    
    rerender(<NumberDisplay {...defaultProps} animationSpeed="fast" />)
    expect(document.querySelector('.animationFast')).toBeInTheDocument()
  })

  it('applies animating class when visible', () => {
    render(<NumberDisplay {...defaultProps} />)
    
    expect(document.querySelector('.displayAnimating')).toBeInTheDocument()
  })

  it('handles different number sequences correctly', () => {
    const longSequence = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
    render(<NumberDisplay {...defaultProps} numbers={longSequence} />)
    
    longSequence.forEach(number => {
      expect(screen.getByText(number.toString())).toBeInTheDocument()
    })
  })

  it('displays time remaining in correct format', () => {
    render(<NumberDisplay {...defaultProps} displayTime={1500} />)
    
    expect(screen.getByText(/\d+s remaining/)).toBeInTheDocument()
  })

  it('handles prop changes correctly', () => {
    const { rerender } = render(<NumberDisplay {...defaultProps} />)
    
    // Change props (new numbers)
    rerender(<NumberDisplay {...defaultProps} numbers={[6, 7, 8]} />)
    
    // Should display new numbers
    expect(screen.getByText('6')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
  })
})