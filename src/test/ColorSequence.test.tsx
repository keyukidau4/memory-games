import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { ColorSequence } from '../components/ColorSequence';
import { GameEngine } from '../services/GameEngine';
import { SequenceGenerator } from '../services/SequenceGenerator';

// Mock the services
vi.mock('../services/GameEngine');
vi.mock('../services/SequenceGenerator');

// Mock color palette
vi.mock('../utils/colorPalette', () => ({
  COLOR_PALETTE: [
    { id: 'red', name: 'Red', hex: '#ef4444', rgb: { r: 239, g: 68, b: 68 } },
    { id: 'blue', name: 'Blue', hex: '#3b82f6', rgb: { r: 59, g: 130, b: 246 } },
    { id: 'green', name: 'Green', hex: '#22c55e', rgb: { r: 34, g: 197, b: 94 } }
  ],
  getColorsForLevel: vi.fn(() => [
    { id: 'red', name: 'Red', hex: '#ef4444', rgb: { r: 239, g: 68, b: 68 } },
    { id: 'blue', name: 'Blue', hex: '#3b82f6', rgb: { r: 59, g: 130, b: 246 } },
    { id: 'green', name: 'Green', hex: '#22c55e', rgb: { r: 34, g: 197, b: 94 } }
  ])
}));

describe('ColorSequence', () => {
  const mockOnGameComplete = vi.fn();
  const mockOnGameExit = vi.fn();
  
  const mockGameEngine = {
    startGame: vi.fn(),
    getState: vi.fn(() => ({
      level: 1,
      score: 0,
      isActive: true,
      startTime: Date.now()
    })),
    updateSequence: vi.fn(),
    clearUserInput: vi.fn(),
    addUserInput: vi.fn(),
    addScore: vi.fn(),
    nextLevel: vi.fn(),
    addMistake: vi.fn(),
    endGame: vi.fn(() => ({
      gameType: 'color-sequence',
      score: 100,
      level: 1,
      duration: 5000,
      accuracy: 100,
      timestamp: Date.now(),
      mistakes: 0
    })),
    destroy: vi.fn()
  };

  const mockSequenceGenerator = {
    calculateSequenceLength: vi.fn(() => 3),
    generateSequence: vi.fn(() => [
      { id: '1', value: { id: 'red', name: 'Red', hex: '#ef4444', rgb: { r: 239, g: 68, b: 68 } }, timestamp: 0, duration: 800 },
      { id: '2', value: { id: 'blue', name: 'Blue', hex: '#3b82f6', rgb: { r: 59, g: 130, b: 246 } }, timestamp: 1000, duration: 800 },
      { id: '3', value: { id: 'green', name: 'Green', hex: '#22c55e', rgb: { r: 34, g: 197, b: 94 } }, timestamp: 2000, duration: 800 }
    ])
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (GameEngine as any).mockImplementation(() => mockGameEngine);
    (SequenceGenerator as any).calculateSequenceLength = mockSequenceGenerator.calculateSequenceLength;
    (SequenceGenerator as any).generateSequence = mockSequenceGenerator.generateSequence;
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('renders game interface correctly', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    expect(screen.getByText('Level:')).toBeInTheDocument();
    expect(screen.getByText('Score:')).toBeInTheDocument();
    expect(screen.getByText('Sequence:')).toBeInTheDocument();
    expect(screen.getByText('Colors:')).toBeInTheDocument();
    expect(screen.getByText('Restart')).toBeInTheDocument();
    expect(screen.getByText('Exit')).toBeInTheDocument();
  });

  it('displays color buttons', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    expect(screen.getByText('Red')).toBeInTheDocument();
    expect(screen.getByText('Blue')).toBeInTheDocument();
    expect(screen.getByText('Green')).toBeInTheDocument();
  });

  it('starts game engine', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    expect(GameEngine).toHaveBeenCalledWith('color-sequence', expect.any(Object));
  });

  it('handles color button clicks', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    const redButton = screen.getByText('Red');
    fireEvent.click(redButton);
    
    // Button should be inactive initially, so click won't do anything
    expect(redButton.closest('button')?.className).toContain('buttonInactive');
  });

  it('handles restart button', async () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    const restartButton = screen.getByText('Restart');
    fireEvent.click(restartButton);
    
    expect(mockGameEngine.destroy).toHaveBeenCalled();
    // New game engine should be created
    expect(GameEngine).toHaveBeenCalledTimes(2);
  });

  it('handles exit button', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    const exitButton = screen.getByText('Exit');
    fireEvent.click(exitButton);
    
    expect(mockOnGameExit).toHaveBeenCalled();
  });

  it('handles high contrast toggle', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    const highContrastButton = screen.getByText('High Contrast');
    fireEvent.click(highContrastButton);
    
    // Should restart the game with high contrast
    expect(mockGameEngine.destroy).toHaveBeenCalled();
  });

  it('buttons are initially inactive', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    const redButton = screen.getByText('Red').closest('button');
    expect(redButton?.className).toContain('buttonInactive');
  });

  it('displays initial game status', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    // Should show preparing message initially
    expect(screen.getByText(/Preparing next sequence/)).toBeInTheDocument();
  });

  it('shows instructions', () => {
    render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    expect(screen.getByText('How to Play:')).toBeInTheDocument();
    expect(screen.getByText(/Watch carefully as colors light up/)).toBeInTheDocument();
    expect(screen.getByText(/Click the color buttons in the same order/)).toBeInTheDocument();
  });

  it('cleans up on unmount', () => {
    const { unmount } = render(<ColorSequence onGameComplete={mockOnGameComplete} onGameExit={mockOnGameExit} />);
    
    unmount();
    
    expect(mockGameEngine.destroy).toHaveBeenCalled();
  });

  it('handles custom initial color count', () => {
    render(
      <ColorSequence 
        onGameComplete={mockOnGameComplete} 
        onGameExit={mockOnGameExit} 
        initialColorCount={4}
      />
    );
    
    // Should still show the basic colors
    expect(screen.getByText('Red')).toBeInTheDocument();
  });

  it('handles high contrast mode initialization', () => {
    render(
      <ColorSequence 
        onGameComplete={mockOnGameComplete} 
        onGameExit={mockOnGameExit} 
        useHighContrast={true}
      />
    );
    
    expect(screen.getByText('Normal')).toBeInTheDocument();
  });
});