import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WordInput } from '../components/WordInput'
import type { WordItem } from '../types'

// Mock CSS modules
vi.mock('../styles/word-input.module.css', () => ({
  default: {
    wordInput: 'wordInput',
    inputMedium: 'inputMedium',
    modeTyping: 'modeTyping',
    modeSelection: 'modeSelection',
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
    inputHelpText: 'inputHelpText',
    selectionContainer: 'selectionContainer',
    selectionGrid: 'selectionGrid',
    selectionButton: 'selectionButton',
    selectionSelected: 'selectionSelected',
    inputActions: 'inputActions',
    submitButton: 'submitButton',
    clearAllButton: 'clearAllButton',
    validationContainer: 'validationContainer',
    validationMessage: 'validationMessage',
    validationValid: 'validationValid',
    validationInvalid: 'validationInvalid',
    validationNeutral: 'validationNeutral',
    previewContainer: 'previewContainer',
    previewLabel: 'previewLabel',
    previewWords: 'previewWords',
    previewWord: 'previewWord',
    previewCorrect: 'previewCorrect',
    previewIncorrect: 'previewIncorrect',
    accuracyStats: 'accuracyStats',
    statCorrect: 'statCorrect',
    statIncorrect: 'statIncorrect',
    statMissed: 'statMissed',
    inputSubmitting: 'inputSubmitting'
  }
}))

describe('WordInput', () => {
  const mockExpectedWords: WordItem[] = [
    { id: '1', word: 'cat', category: 'animals', difficulty: 1 },
    { id: '2', word: 'dog', category: 'animals', difficulty: 1 },
    { id: '3', word: 'tree', category: 'nature', difficulty: 1 }
  ]

  const mockSelectionOptions = ['cat', 'dog', 'tree', 'bird', 'fish', 'flower']

  const defaultProps = {
    expectedWords: mockExpectedWords,
    onSubmit: vi.fn(),
    isVisible: true
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Typing Mode', () => {
    it('renders typing input when visible', () => {
      render(<WordInput {...defaultProps} mode="typing" />)
      
      expect(screen.getByText('Type the words you remember:')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Enter the words you remember...')).toBeInTheDocument()
    })

    it('does not render when not visible', () => {
      render(<WordInput {...defaultProps} isVisible={false} />)
      
      expect(screen.queryByText('Type the words you remember:')).not.toBeInTheDocument()
    })

    it('parses typed input correctly', async () => {
      const user = userEvent.setup()
      const onInputChange = vi.fn()
      
      render(<WordInput {...defaultProps} mode="typing" onInputChange={onInputChange} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat dog tree')
      
      expect(onInputChange).toHaveBeenLastCalledWith(['cat', 'dog', 'tree'])
    })

    it('handles comma-separated input', async () => {
      const user = userEvent.setup()
      const onInputChange = vi.fn()
      
      render(<WordInput {...defaultProps} mode="typing" onInputChange={onInputChange} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat, dog, tree')
      
      expect(onInputChange).toHaveBeenLastCalledWith(['cat', 'dog', 'tree'])
    })

    it('submits correct input on form submission', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      
      render(<WordInput {...defaultProps} mode="typing" onSubmit={onSubmit} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat dog tree')
      
      const submitButton = screen.getByText('Submit Answer')
      await user.click(submitButton)
      
      expect(onSubmit).toHaveBeenCalledWith(['cat', 'dog', 'tree'])
    })

    it('submits on Enter key press', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      
      render(<WordInput {...defaultProps} mode="typing" onSubmit={onSubmit} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat dog')
      await user.keyboard('{Enter}')
      
      expect(onSubmit).toHaveBeenCalledWith(['cat', 'dog'])
    })

    it('shows clear button when input has text', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      
      // Clear button should not be visible initially
      expect(screen.queryByLabelText('Clear input')).not.toBeInTheDocument()
      
      await user.type(input, 'cat')
      
      // Clear button should be visible after typing
      expect(screen.getByLabelText('Clear input')).toBeInTheDocument()
    })

    it('clears input when clear button is clicked', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat dog')
      
      const clearButton = screen.getByLabelText('Clear input')
      await user.click(clearButton)
      
      expect(input).toHaveValue('')
    })

    it('shows validation feedback', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" showValidation={true} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      
      // Type correct words
      await user.type(input, 'cat dog tree')
      expect(screen.getByText('✓ Perfect! All words correct.')).toBeInTheDocument()
      
      // Type too many words
      await user.clear(input)
      await user.type(input, 'cat dog tree bird fish')
      expect(screen.getByText('⚠ Too many words or some incorrect.')).toBeInTheDocument()
    })

    it('shows word preview with correctness indicators', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" showValidation={true} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat wrong tree')
      
      expect(screen.getByText('Your words:')).toBeInTheDocument()
      
      const previewWords = screen.getAllByText(/cat|wrong|tree/)
      expect(previewWords).toHaveLength(6) // 3 in preview + 3 in input
    })
  })

  describe('Selection Mode', () => {
    it('renders selection buttons when in selection mode', () => {
      render(
        <WordInput 
          {...defaultProps} 
          mode="selection" 
          selectionOptions={mockSelectionOptions}
        />
      )
      
      expect(screen.getByText('Select the words you remember:')).toBeInTheDocument()
      
      mockSelectionOptions.forEach(word => {
        expect(screen.getByText(word)).toBeInTheDocument()
      })
    })

    it('toggles word selection on button click', async () => {
      const user = userEvent.setup()
      const onInputChange = vi.fn()
      
      render(
        <WordInput 
          {...defaultProps} 
          mode="selection" 
          selectionOptions={mockSelectionOptions}
          onInputChange={onInputChange}
        />
      )
      
      const catButton = screen.getByText('cat')
      await user.click(catButton)
      
      expect(onInputChange).toHaveBeenLastCalledWith(['cat'])
      expect(catButton).toHaveAttribute('aria-pressed', 'true')
      
      // Click again to deselect
      await user.click(catButton)
      expect(onInputChange).toHaveBeenLastCalledWith([])
      expect(catButton).toHaveAttribute('aria-pressed', 'false')
    })

    it('allows multiple word selection', async () => {
      const user = userEvent.setup()
      const onInputChange = vi.fn()
      
      render(
        <WordInput 
          {...defaultProps} 
          mode="selection" 
          selectionOptions={mockSelectionOptions}
          onInputChange={onInputChange}
        />
      )
      
      await user.click(screen.getByText('cat'))
      await user.click(screen.getByText('dog'))
      
      expect(onInputChange).toHaveBeenLastCalledWith(['cat', 'dog'])
    })

    it('submits selected words', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      
      render(
        <WordInput 
          {...defaultProps} 
          mode="selection" 
          selectionOptions={mockSelectionOptions}
          onSubmit={onSubmit}
        />
      )
      
      await user.click(screen.getByText('cat'))
      await user.click(screen.getByText('tree'))
      
      const submitButton = screen.getByText('Submit Answer')
      await user.click(submitButton)
      
      expect(onSubmit).toHaveBeenCalledWith(['cat', 'tree'])
    })
  })

  describe('Common Features', () => {
    it('displays correct word count in hint', () => {
      render(<WordInput {...defaultProps} />)
      
      expect(screen.getByText(/Expected: 3 words/)).toBeInTheDocument()
    })

    it('disables all inputs when disabled prop is true', () => {
      render(
        <WordInput 
          {...defaultProps} 
          mode="typing" 
          disabled={true}
        />
      )
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      const submitButton = screen.getByText('Submit Answer')
      const clearButton = screen.getByText('Clear All')
      
      expect(input).toBeDisabled()
      expect(submitButton).toBeDisabled()
      expect(clearButton).toBeDisabled()
    })

    it('disables submit button when no input provided', () => {
      render(<WordInput {...defaultProps} />)
      
      const submitButton = screen.getByText('Submit Answer')
      expect(submitButton).toBeDisabled()
    })

    it('enables submit button when input is provided', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      const submitButton = screen.getByText('Submit Answer')
      
      expect(submitButton).toBeDisabled()
      
      await user.type(input, 'cat')
      expect(submitButton).not.toBeDisabled()
    })

    it('clears all input when Clear All button is clicked', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat dog')
      
      const clearAllButton = screen.getByText('Clear All')
      await user.click(clearAllButton)
      
      expect(input).toHaveValue('')
    })

    it('shows accuracy statistics', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" showValidation={true} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat wrong tree')
      
      // Should show correct, incorrect, and missed counts
      expect(screen.getByText(/✓ 2/)).toBeInTheDocument() // 2 correct
      expect(screen.getByText(/✗ 1/)).toBeInTheDocument() // 1 incorrect
      expect(screen.getByText(/\? 1/)).toBeInTheDocument() // 1 missed (dog)
    })

    it('applies correct size classes', () => {
      const { rerender } = render(<WordInput {...defaultProps} size="small" />)
      expect(document.querySelector('.inputSmall')).toBeInTheDocument()
      
      rerender(<WordInput {...defaultProps} size="large" />)
      expect(document.querySelector('.inputLarge')).toBeInTheDocument()
    })

    it('has proper accessibility attributes', () => {
      render(<WordInput {...defaultProps} />)
      
      const inputRegion = screen.getByRole('region', { name: 'Word input section' })
      expect(inputRegion).toBeInTheDocument()
      
      const input = screen.getByLabelText('Word list input')
      expect(input).toHaveAttribute('aria-describedby', 'input-validation')
    })

    it('shows feedback animation on submit', async () => {
      const user = userEvent.setup()
      
      render(<WordInput {...defaultProps} mode="typing" />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      await user.type(input, 'cat')
      
      const submitButton = screen.getByText('Submit Answer')
      await user.click(submitButton)
      
      // Should temporarily show submitting class
      expect(document.querySelector('.inputSubmitting')).toBeInTheDocument()
    })

    it('focuses input on mount when autoFocus is true', () => {
      render(<WordInput {...defaultProps} mode="typing" autoFocus={true} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      expect(input).toHaveFocus()
    })

    it('does not focus input when autoFocus is false', () => {
      render(<WordInput {...defaultProps} mode="typing" autoFocus={false} />)
      
      const input = screen.getByPlaceholderText('Enter the words you remember...')
      expect(input).not.toHaveFocus()
    })
  })
})