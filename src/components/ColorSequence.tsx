import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ColorButton } from './ColorButton';
import { GameEngine } from '../services/GameEngine';
import { SequenceGenerator } from '../services/SequenceGenerator';
import { COLOR_PALETTE, getColorsForLevel } from '../utils/colorPalette';
import type { GameResult, GameConfig, SequenceItem, Color } from '../types';
import styles from '../styles/color-sequence.module.css';

interface ColorSequenceProps {
  onGameComplete: (result: GameResult) => void;
  onGameExit: () => void;
  initialColorCount?: number;
  useHighContrast?: boolean;
}

interface ColorSequenceState {
  currentSequence: SequenceItem[];
  userInput: Color[];
  availableColors: Color[];
  currentSequenceIndex: number;
  isPlayingSequence: boolean;
  isInputPhase: boolean;
  highlightedColorId: string | undefined;
  level: number;
  score: number;
  mistakes: number;
  gameStarted: boolean;
  isComplete: boolean;
  useHighContrast: boolean;
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 15,
  timePerItem: 800,
  sequenceStartLength: 3,
  gridSize: { rows: 2, cols: 3 }, // 6 colors initially
  difficultyProgression: 'linear'
};

export const ColorSequence: React.FC<ColorSequenceProps> = ({
  onGameComplete,
  onGameExit,
  initialColorCount = 6,
  useHighContrast = false
}) => {
  const gameEngineRef = useRef<GameEngine | null>(null);
  const sequenceTimeoutRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);

  const [gameState, setGameState] = useState<ColorSequenceState>({
    currentSequence: [],
    userInput: [],
    availableColors: [],
    currentSequenceIndex: 0,
    isPlayingSequence: false,
    isInputPhase: false,
    highlightedColorId: undefined,
    level: 1,
    score: 0,
    mistakes: 0,
    gameStarted: false,
    isComplete: false,
    useHighContrast
  });

  // Initialize game engine and colors
  useEffect(() => {
    const config = { ...DEFAULT_CONFIG };
    gameEngineRef.current = new GameEngine('color-sequence', config);

    // Generate available colors based on level
    const colors = getColorsForLevel(1, gameState.useHighContrast).slice(0, initialColorCount);
    setGameState(prev => ({
      ...prev,
      availableColors: colors
    }));

    return () => {
      gameEngineRef.current?.destroy();
      clearAllTimeouts();
    };
  }, [initialColorCount, gameState.useHighContrast]);

  // Clear all timeouts
  const clearAllTimeouts = useCallback(() => {
    if (sequenceTimeoutRef.current) {
      clearTimeout(sequenceTimeoutRef.current);
      sequenceTimeoutRef.current = null;
    }
    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = null;
    }
  }, []);

  // Generate new sequence for current level
  const generateSequence = useCallback((level: number): SequenceItem[] => {
    const sequenceLength = SequenceGenerator.calculateSequenceLength('color-sequence', level);
    const availableColors = getColorsForLevel(level, gameState.useHighContrast);

    return SequenceGenerator.generateSequence({
      gameType: 'color-sequence',
      level,
      sequenceLength,
      availableColors
    });
  }, [gameState.useHighContrast]);

  // Start new round
  const startNewRound = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    const engineState = engine.getState();
    const newSequence = generateSequence(engineState.level);
    
    // Update available colors for current level
    const levelColors = getColorsForLevel(engineState.level, gameState.useHighContrast);
    
    engine.updateSequence(newSequence.map(item => item.value));
    engine.clearUserInput();

    setGameState(prev => ({
      ...prev,
      currentSequence: newSequence,
      userInput: [],
      availableColors: levelColors,
      currentSequenceIndex: 0,
      isPlayingSequence: true,
      isInputPhase: false,
      highlightedColorId: undefined,
      level: engineState.level,
      score: engineState.score
    }));

    // Start playing the sequence
    playSequence(newSequence);
  }, [generateSequence, gameState.useHighContrast]);

  // Play sequence with timing
  const playSequence = useCallback((sequence: SequenceItem[]) => {
    let currentIndex = 0;
    
    const playNextItem = () => {
      if (currentIndex >= sequence.length) {
        // Sequence complete, start input phase
        setGameState(prev => ({
          ...prev,
          isPlayingSequence: false,
          isInputPhase: true,
          highlightedColorId: undefined
        }));
        return;
      }

      const item = sequence[currentIndex];
      const color = item.value as Color;

      // Highlight color
      setGameState(prev => ({
        ...prev,
        highlightedColorId: color.id,
        currentSequenceIndex: currentIndex
      }));

      // Clear highlight after duration
      highlightTimeoutRef.current = window.setTimeout(() => {
        setGameState(prev => ({
          ...prev,
          highlightedColorId: undefined
        }));

        // Schedule next item
        const nextDelay = currentIndex < sequence.length - 1 ? 300 : 600; // Shorter gap between items, longer before input
        sequenceTimeoutRef.current = window.setTimeout(() => {
          currentIndex++;
          playNextItem();
        }, nextDelay);
      }, item.duration);
    };

    // Start with a small delay
    sequenceTimeoutRef.current = window.setTimeout(playNextItem, 500);
  }, []);

  // Handle color button click during input phase
  const handleColorClick = useCallback((color: Color) => {
    const engine = gameEngineRef.current;
    if (!engine || !gameState.isInputPhase) return;

    const engineState = engine.getState();
    if (!engineState.isActive) return;

    const newUserInput = [...gameState.userInput, color];
    const expectedSequence = gameState.currentSequence.map(item => item.value as Color);
    const currentInputIndex = newUserInput.length - 1;

    // Add input to game engine
    engine.addUserInput(color);

    // Check if current input is correct
    const expectedColor = expectedSequence[currentInputIndex];
    const isCorrect = color.id === expectedColor.id;

    if (!isCorrect) {
      // Wrong input - end game
      handleGameEnd(false);
      return;
    }

    setGameState(prev => ({
      ...prev,
      userInput: newUserInput
    }));

    // Check if sequence is complete
    if (newUserInput.length === expectedSequence.length) {
      // Sequence completed successfully
      handleSequenceComplete();
    }
  }, [gameState]);

  // Handle successful sequence completion
  const handleSequenceComplete = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    const engineState = engine.getState();
    
    // Calculate score for this round
    const baseScore = 100;
    const levelBonus = engineState.level * 20;
    const sequenceBonus = gameState.currentSequence.length * 15;
    const speedBonus = Math.max(0, 60 - Math.floor((Date.now() - engineState.startTime) / 1000));
    const roundScore = baseScore + levelBonus + sequenceBonus + speedBonus;

    engine.addScore(roundScore);

    // Check if max level reached
    if (engineState.level >= DEFAULT_CONFIG.maxLevel) {
      handleGameEnd(true);
      return;
    }

    // Advance to next level
    engine.nextLevel();
    
    // Brief pause before next round
    sequenceTimeoutRef.current = window.setTimeout(() => {
      startNewRound();
    }, 2000);

  }, [startNewRound, gameState.currentSequence.length]);

  // Handle game end
  const handleGameEnd = useCallback((success: boolean) => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    clearAllTimeouts();

    if (!success) {
      engine.addMistake();
    }

    try {
      const result = engine.endGame();
      
      setGameState(prev => ({
        ...prev,
        isComplete: true,
        isInputPhase: false,
        isPlayingSequence: false,
        mistakes: result.mistakes,
        score: result.score
      }));

      // Delay before calling completion callback
      setTimeout(() => {
        onGameComplete(result);
      }, 1000);

    } catch (error) {
      console.error('Error ending game:', error);
    }
  }, [clearAllTimeouts, onGameComplete]);

  // Initialize game
  const initializeGame = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    try {
      engine.startGame();
      
      setGameState(prev => ({
        ...prev,
        gameStarted: true,
        level: 1,
        score: 0,
        mistakes: 0,
        isComplete: false
      }));

      // Start first round after brief delay
      sequenceTimeoutRef.current = window.setTimeout(() => {
        startNewRound();
      }, 1000);

    } catch (error) {
      console.error('Failed to initialize game:', error);
    }
  }, [startNewRound]);

  // Start game on mount
  useEffect(() => {
    if (gameState.availableColors.length > 0) {
      initializeGame();
    }
  }, [initializeGame, gameState.availableColors.length]);

  // Handle restart
  const handleRestart = useCallback(() => {
    clearAllTimeouts();
    
    gameEngineRef.current?.destroy();
    const config = { ...DEFAULT_CONFIG };
    gameEngineRef.current = new GameEngine('color-sequence', config);
    
    setGameState(prev => ({
      ...prev,
      currentSequence: [],
      userInput: [],
      currentSequenceIndex: 0,
      isPlayingSequence: false,
      isInputPhase: false,
      highlightedColorId: undefined,
      level: 1,
      score: 0,
      mistakes: 0,
      gameStarted: false,
      isComplete: false
    }));

    initializeGame();
  }, [initializeGame, clearAllTimeouts]);

  // Handle high contrast toggle
  const handleHighContrastToggle = useCallback(() => {
    if (gameState.isPlayingSequence || gameState.isInputPhase) return;
    
    setGameState(prev => ({
      ...prev,
      useHighContrast: !prev.useHighContrast
    }));
    
    handleRestart();
  }, [gameState.isPlayingSequence, gameState.isInputPhase, handleRestart]);

  // Get game status message
  const getStatusMessage = () => {
    if (gameState.isComplete) {
      return `Game Over! Final Score: ${gameState.score}`;
    }
    if (gameState.isPlayingSequence) {
      return `Watch the color sequence... (${gameState.currentSequenceIndex + 1}/${gameState.currentSequence.length})`;
    }
    if (gameState.isInputPhase) {
      return `Repeat the color sequence (${gameState.userInput.length}/${gameState.currentSequence.length})`;
    }
    if (!gameState.gameStarted) {
      return 'Get ready to watch the colors!';
    }
    return 'Preparing next sequence...';
  };

  return (
    <div className={styles.colorSequence}>
      {/* Game Header */}
      <div className={styles.gameHeader}>
        <div className={styles.gameStats}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Level:</span>
            <span className={styles.statValue}>{gameState.level}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Score:</span>
            <span className={styles.statValue}>{gameState.score}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Sequence:</span>
            <span className={styles.statValue}>{gameState.currentSequence.length}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Colors:</span>
            <span className={styles.statValue}>{gameState.availableColors.length}</span>
          </div>
        </div>
        
        <div className={styles.gameControls}>
          <button 
            onClick={handleHighContrastToggle}
            className={styles.controlButton}
            disabled={gameState.isPlayingSequence || gameState.isInputPhase}
            title="Toggle high contrast colors for accessibility"
          >
            {gameState.useHighContrast ? 'Normal' : 'High Contrast'}
          </button>
          <button 
            onClick={handleRestart}
            className={styles.controlButton}
            disabled={gameState.isPlayingSequence}
          >
            Restart
          </button>
          <button 
            onClick={onGameExit}
            className={styles.controlButton}
          >
            Exit
          </button>
        </div>
      </div>

      {/* Game Status */}
      <div className={styles.gameMessage}>
        <p>{getStatusMessage()}</p>
      </div>

      {/* Color Buttons Grid */}
      <div className={styles.gameArea}>
        <div className={styles.colorGrid}>
          {gameState.availableColors.map((color) => (
            <ColorButton
              key={color.id}
              color={color}
              isHighlighted={gameState.highlightedColorId === color.id}
              isActive={gameState.isInputPhase}
              isDisabled={gameState.isComplete || gameState.isPlayingSequence}
              onClick={gameState.isInputPhase ? handleColorClick : undefined}
              size="large"
              highlightDuration={600}
              className={styles.colorButton}
            />
          ))}
        </div>
      </div>

      {/* Progress Indicator */}
      {gameState.isInputPhase && (
        <div className={styles.progressContainer}>
          <div className={styles.progressLabel}>
            Input Progress: {gameState.userInput.length} / {gameState.currentSequence.length}
          </div>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill}
              style={{ 
                width: `${(gameState.userInput.length / gameState.currentSequence.length) * 100}%` 
              }}
            />
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className={styles.instructions}>
        <h3>How to Play:</h3>
        <ol>
          <li>Watch carefully as colors light up in sequence</li>
          <li>Click the color buttons in the same order</li>
          <li>Each level adds more colors and longer sequences</li>
          <li>Use high contrast mode for better accessibility</li>
          <li>Make a mistake and the game ends!</li>
        </ol>
      </div>

      {/* Sequence Display (for debugging/reference) */}
      {import.meta.env.DEV && gameState.currentSequence.length > 0 && (
        <div className={styles.debugInfo}>
          <p>Sequence: {gameState.currentSequence.map(item => (item.value as Color).name).join(' → ')}</p>
          <p>User Input: {gameState.userInput.map(color => color.name).join(' → ')}</p>
        </div>
      )}
    </div>
  );
};

export default ColorSequence;