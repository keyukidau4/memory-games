import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MainMenu } from '../components/MainMenu'
import { NavigationProvider } from '../contexts/NavigationContext'
import type { GameType } from '../types'

// Mock navigation functions
const mockNavigateToGame = vi.fn()
const mockNavigateToStatistics = vi.fn()
const mockNavigateToMenu = vi.fn()

const navigationValue = {
  navigateToGame: mockNavigateToGame,
  navigateToStatistics: mockNavigateToStatistics,
  navigateToMenu: mockNavigateToMenu
}

const renderMainMenu = () => {
  return render(
    <NavigationProvider value={navigationValue}>
      <MainMenu />
    </NavigationProvider>
  )
}

describe('MainMenu Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the main menu with header', () => {
    renderMainMenu()
    
    expect(screen.getByText('Choose Your Memory Challenge')).toBeInTheDocument()
    expect(screen.getByText('Select a game to start training your memory skills')).toBeInTheDocument()
  })

  it('displays all 7 game options', () => {
    renderMainMenu()
    
    // Check that all game titles are present
    expect(screen.getByText('Memory Match')).toBeInTheDocument()
    expect(screen.getByText('Sequence Memory')).toBeInTheDocument()
    expect(screen.getByText('Number Recall')).toBeInTheDocument()
    expect(screen.getByText('Word Memory')).toBeInTheDocument()
    expect(screen.getByText('Pattern Tap')).toBeInTheDocument()
    expect(screen.getByText('Sound Memory')).toBeInTheDocument()
    expect(screen.getByText('Color Sequence')).toBeInTheDocument()
  })

  it('displays game descriptions', () => {
    renderMainMenu()
    
    expect(screen.getByText('Match pairs of cards to improve visual memory')).toBeInTheDocument()
    expect(screen.getByText('Remember and repeat light patterns')).toBeInTheDocument()
    expect(screen.getByText('Memorize and recall number sequences')).toBeInTheDocument()
  })

  it('displays game icons', () => {
    renderMainMenu()
    
    expect(screen.getByText('🃏')).toBeInTheDocument()
    expect(screen.getByText('💡')).toBeInTheDocument()
    expect(screen.getByText('🔢')).toBeInTheDocument()
    expect(screen.getByText('📝')).toBeInTheDocument()
    expect(screen.getByText('🎯')).toBeInTheDocument()
    expect(screen.getByText('🔊')).toBeInTheDocument()
    expect(screen.getByText('🌈')).toBeInTheDocument()
  })

  it('calls navigateToGame when a game card is clicked', () => {
    renderMainMenu()
    
    const memoryMatchCard = screen.getByRole('button', { name: /Play Memory Match/ })
    fireEvent.click(memoryMatchCard)
    
    expect(mockNavigateToGame).toHaveBeenCalledWith('memory-match')
  })

  it('calls navigateToGame with correct game type for each game', () => {
    renderMainMenu()
    
    const gameTests: Array<{ name: RegExp; type: GameType }> = [
      { name: /Play Memory Match/, type: 'memory-match' },
      { name: /Play Sequence Memory/, type: 'sequence-memory' },
      { name: /Play Number Recall/, type: 'number-recall' },
      { name: /Play Word Memory/, type: 'word-memory' },
      { name: /Play Pattern Tap/, type: 'pattern-tap' },
      { name: /Play Sound Memory/, type: 'sound-memory' },
      { name: /Play Color Sequence/, type: 'color-sequence' }
    ]

    gameTests.forEach(({ name, type }) => {
      const gameCard = screen.getByRole('button', { name })
      fireEvent.click(gameCard)
      expect(mockNavigateToGame).toHaveBeenCalledWith(type)
    })

    expect(mockNavigateToGame).toHaveBeenCalledTimes(7)
  })

  it('displays statistics button', () => {
    renderMainMenu()
    
    const statisticsButton = screen.getByRole('button', { name: /View Statistics/ })
    expect(statisticsButton).toBeInTheDocument()
    expect(statisticsButton).toHaveTextContent('📊 View Statistics')
  })

  it('calls navigateToStatistics when statistics button is clicked', () => {
    renderMainMenu()
    
    const statisticsButton = screen.getByRole('button', { name: /View Statistics/ })
    fireEvent.click(statisticsButton)
    
    expect(mockNavigateToStatistics).toHaveBeenCalledTimes(1)
  })

  it('has proper accessibility attributes', () => {
    renderMainMenu()
    
    const memoryMatchCard = screen.getByRole('button', { 
      name: 'Play Memory Match: Match pairs of cards to improve visual memory' 
    })
    expect(memoryMatchCard).toBeInTheDocument()
    
    const sequenceMemoryCard = screen.getByRole('button', { 
      name: 'Play Sequence Memory: Remember and repeat light patterns' 
    })
    expect(sequenceMemoryCard).toBeInTheDocument()
  })

  it('renders game cards as buttons for keyboard navigation', () => {
    renderMainMenu()
    
    const gameButtons = screen.getAllByRole('button')
    // 7 game cards + 1 statistics button = 8 buttons
    expect(gameButtons).toHaveLength(8)
    
    // Check that game cards are focusable
    gameButtons.slice(0, 7).forEach(button => {
      expect(button).toHaveAttribute('aria-label')
    })
  })
})