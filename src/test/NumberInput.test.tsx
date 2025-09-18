import { render, screen, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import NumberInput from '../components/NumberInput'

// Mock CSS modules
vi.mock('../styles/number-input.module.css', () => ({
  default: {
    numberInput: 'numberInput',
    inputMedium: 'inputMedium',
    inputSmall: 'inputSmall',
    inputLarge: 'inputLarge',
    inputSubmitting: 'inputSubmitting',
    inputHeader: 'inputHeader',
    inputTitle: 'inputTitle',
    inputHint: 'inputHint',
    inputForm: 'inputForm',
    inputContainer: 'inputContainer',
    inputField: 'inputField',
    neutral: 'neutral',
    valid: 'valid',
    invalid: 'invalid',
    inputDisabled: 'inputDisabled',
    clearButton: 'clearButton',
    inputActions: 'inputActions',
    submitButton: 'submitButton',
    validationContainer: 'validationContainer',
    validationMessage: 'validationMessage',
    validationValid: 'validationValid',
    validationInvalid: 'validationInvalid',
    validationNeutral: 'validationNeutral',
    previewContainer: 'previewContainer',
    previewLabel: 'previewLabel',
    previewNumbers: 'previewNumbers',
    previewNumber: 'previewNumber'
  }
}))

describe('NumberInput', () => {
  const mockOnSubmit = vi.fn()
  const mockOnInputChange = vi.fn()
  
  const defaultProps = {
    expectedLength: 5,
    onSubmit: mockOnSubmit,
    isVisible: true
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders correctly when visible', () => {
    render(<NumberInput {...defaultProps} />)
    
    expect(screen.getByRole('region', { name: /number input section/i })).toBeInTheDocument()
    expect(screen.getByText('Enter the numbers in order:')).toBeInTheDocument()
    expect(screen.getByText('Expected: 5 digits | Entered: 0')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /number sequence input/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /submit answer/i })).toBeInTheDocument()
  })

  it('does not render when not visible', () => {
    render(<NumberInput {...defaultProps} isVisible={false} />)
    
    expect(screen.queryByRole('region', { name: /number input section/i })).not.toBeInTheDocument()
  })

  it('focuses input on mount when autoFocus is true', () => {
    render(<NumberInput {...defaultProps} autoFocus={true} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    expect(input).toHaveFocus()
  })

  it('does not focus input when autoFocus is false', () => {
    render(<NumberInput {...defaultProps} autoFocus={false} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    expect(input).not.toHaveFocus()
  })

  it('handles text input correctly', () => {
    render(<NumberInput {...defaultProps} onInputChange={mockOnInputChange} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '12345' } })
    
    expect(input).toHaveValue('12345')
    expect(mockOnInputChange).toHaveBeenLastCalledWith([1, 2, 3, 4, 5])
  })

  it('filters out non-numeric characters', () => {
    render(<NumberInput {...defaultProps} onInputChange={mockOnInputChange} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '1a2b3c4d5e' } })
    
    expect(input).toHaveValue('1a2b3c4d5e')
    expect(mockOnInputChange).toHaveBeenLastCalledWith([1, 2, 3, 4, 5])
  })

  it('shows validation states correctly', () => {
    render(<NumberInput {...defaultProps} showValidation={true} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    // Neutral state (partial input)
    fireEvent.change(input, { target: { value: '123' } })
    expect(screen.getByText('Keep typing... (3/5)')).toBeInTheDocument()
    expect(input).toHaveClass('neutral')
    
    // Valid state (correct length)
    fireEvent.change(input, { target: { value: '12345' } })
    expect(screen.getByText('✓ Correct length! Ready to submit.')).toBeInTheDocument()
    expect(input).toHaveClass('valid')
    
    // Invalid state (too long)
    fireEvent.change(input, { target: { value: '123456' } })
    expect(screen.getByText('⚠ Too many digits. Expected 5.')).toBeInTheDocument()
    expect(input).toHaveClass('invalid')
  })

  it('updates digit count display', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '123' } })
    expect(screen.getByText('Expected: 5 digits | Entered: 3')).toBeInTheDocument()
  })

  it('shows preview of entered numbers', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '123' } })
    
    expect(screen.getByText('Your input:')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('submits form correctly', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    const submitButton = screen.getByRole('button', { name: /submit answer/i })
    
    fireEvent.change(input, { target: { value: '12345' } })
    fireEvent.click(submitButton)
    
    expect(mockOnSubmit).toHaveBeenCalledWith([1, 2, 3, 4, 5])
  })

  it('submits on Enter key press', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '12345' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    
    expect(mockOnSubmit).toHaveBeenCalledWith([1, 2, 3, 4, 5])
  })

  it('disables submit button when no input', () => {
    render(<NumberInput {...defaultProps} />)
    
    const submitButton = screen.getByRole('button', { name: /submit answer/i })
    expect(submitButton).toBeDisabled()
  })

  it('enables submit button when there is input', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    const submitButton = screen.getByRole('button', { name: /submit answer/i })
    
    fireEvent.change(input, { target: { value: '1' } })
    expect(submitButton).not.toBeDisabled()
  })

  it('shows clear button when there is input', () => {
    render(<NumberInput {...defaultProps} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    expect(screen.queryByRole('button', { name: /clear input/i })).not.toBeInTheDocument()
    
    fireEvent.change(input, { target: { value: '123' } })
    expect(screen.getByRole('button', { name: /clear input/i })).toBeInTheDocument()
  })

  it('clears input when clear button is clicked', () => {
    render(<NumberInput {...defaultProps} onInputChange={mockOnInputChange} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '123' } })
    expect(input).toHaveValue('123')
    
    const clearButton = screen.getByRole('button', { name: /clear input/i })
    fireEvent.click(clearButton)
    
    expect(input).toHaveValue('')
    expect(mockOnInputChange).toHaveBeenLastCalledWith([])
  })

  it('handles disabled state correctly', () => {
    render(<NumberInput {...defaultProps} disabled={true} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    const submitButton = screen.getByRole('button', { name: /submit answer/i })
    
    expect(input).toBeDisabled()
    expect(input).toHaveClass('inputDisabled')
    expect(submitButton).toBeDisabled()
  })

  it('applies correct size classes', () => {
    const { rerender } = render(<NumberInput {...defaultProps} size="small" />)
    expect(document.querySelector('.inputSmall')).toBeInTheDocument()
    
    rerender(<NumberInput {...defaultProps} size="large" />)
    expect(document.querySelector('.inputLarge')).toBeInTheDocument()
  })

  it('uses custom placeholder', () => {
    const customPlaceholder = 'Type your numbers here...'
    render(<NumberInput {...defaultProps} placeholder={customPlaceholder} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    expect(input).toHaveAttribute('placeholder', customPlaceholder)
  })

  it('limits input length reasonably', () => {
    render(<NumberInput {...defaultProps} expectedLength={3} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    // Try to type more than expectedLength + 5
    fireEvent.change(input, { target: { value: '123456789012345' } })
    
    // Should be limited to expectedLength + 5 = 8 characters
    expect(input.value.length).toBeLessThanOrEqual(8)
  })

  it('does not show validation when showValidation is false', () => {
    render(<NumberInput {...defaultProps} showValidation={false} />)
    
    const input = screen.getByRole('textbox', { name: /number sequence input/i })
    
    fireEvent.change(input, { target: { value: '123456' } }) // More than expected
    
    expect(screen.queryByText(/too many digits/i)).not.toBeInTheDocument()
    expect(input).toHaveClass('neutral')
  })
})