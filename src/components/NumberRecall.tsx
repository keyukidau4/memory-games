import React, { useState, useEffect, useCallback, useRef } from "react";
import { NumberDisplay } from "./NumberDisplay";
import { NumberInput } from "./NumberInput";
import { GameEngine } from "../services/GameEngine";
// SequenceGenerator not needed for NumberRecall
import type { GameResult, GameConfig } from "../types";
import styles from "../styles/number-recall.module.css";

interface NumberRecallProps {
  onGameComplete: (result: GameResult) => void;
  onGameExit: () => void;
  initialDifficulty?: "easy" | "medium" | "hard";
}

interface NumberRecallState {
  currentNumbers: number[];
  userInput: number[];
  isDisplayPhase: boolean;
  isInputPhase: boolean;
  level: number;
  score: number;
  mistakes: number;
  gameStarted: boolean;
  isComplete: boolean;
  displayTime: number;
  sequenceLength: number;
}

const DEFAULT_CONFIG: GameConfig = {
  initialLevel: 1,
  maxLevel: 15,
  timePerItem: 1500, // 1.5 seconds per digit
  sequenceStartLength: 3,
  gridSize: { rows: 1, cols: 1 }, // Not used for number recall
  difficultyProgression: "linear",
};

const DIFFICULTY_SETTINGS = {
  easy: { timePerItem: 2000, startLength: 3 },
  medium: { timePerItem: 1500, startLength: 4 },
  hard: { timePerItem: 1000, startLength: 5 },
};

export const NumberRecall: React.FC<NumberRecallProps> = ({
  onGameComplete,
  onGameExit,
  initialDifficulty = "medium",
}) => {
  const gameEngineRef = useRef<GameEngine | null>(null);
  const displayTimeoutRef = useRef<number | null>(null);

  const [difficulty, setDifficulty] = useState(initialDifficulty);
  const [gameState, setGameState] = useState<NumberRecallState>({
    currentNumbers: [],
    userInput: [],
    isDisplayPhase: false,
    isInputPhase: false,
    level: 1,
    score: 0,
    mistakes: 0,
    gameStarted: false,
    isComplete: false,
    displayTime: DIFFICULTY_SETTINGS[initialDifficulty].timePerItem * 3,
    sequenceLength: DIFFICULTY_SETTINGS[initialDifficulty].startLength,
  });

  // Initialize game engine
  useEffect(() => {
    const config = {
      ...DEFAULT_CONFIG,
      timePerItem: DIFFICULTY_SETTINGS[difficulty].timePerItem,
      sequenceStartLength: DIFFICULTY_SETTINGS[difficulty].startLength,
    };
    gameEngineRef.current = new GameEngine("number-recall", config);

    return () => {
      gameEngineRef.current?.destroy();
      clearAllTimeouts();
    };
  }, [difficulty]);

  // Clear all timeouts
  const clearAllTimeouts = useCallback(() => {
    if (displayTimeoutRef.current) {
      clearTimeout(displayTimeoutRef.current);
      displayTimeoutRef.current = null;
    }
  }, []);

  // Generate new number sequence for current level
  const generateNumberSequence = useCallback(
    (level: number): number[] => {
      const baseLength = DIFFICULTY_SETTINGS[difficulty].startLength;
      const sequenceLength = baseLength + Math.floor((level - 1) / 2); // Increase length every 2 levels
      const maxLength = 10; // Maximum sequence length

      const actualLength = Math.min(sequenceLength, maxLength);
      const numbers: number[] = [];

      for (let i = 0; i < actualLength; i++) {
        numbers.push(Math.floor(Math.random() * 10));
      }

      return numbers;
    },
    [difficulty]
  );

  // Calculate display time based on sequence length and difficulty
  const calculateDisplayTime = useCallback(
    (sequenceLength: number): number => {
      const baseTime = DIFFICULTY_SETTINGS[difficulty].timePerItem;
      return baseTime * sequenceLength;
    },
    [difficulty]
  );

  // Start new round
  const startNewRound = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    const engineState = engine.getState();
    const newNumbers = generateNumberSequence(engineState.level);
    const displayTime = calculateDisplayTime(newNumbers.length);

    engine.updateSequence(newNumbers);
    engine.clearUserInput();

    setGameState((prev) => ({
      ...prev,
      currentNumbers: newNumbers,
      userInput: [],
      isDisplayPhase: true,
      isInputPhase: false,
      level: engineState.level,
      score: engineState.score,
      displayTime,
      sequenceLength: newNumbers.length,
    }));
  }, [generateNumberSequence, calculateDisplayTime]);

  // Handle display phase completion
  const handleDisplayComplete = useCallback(() => {
    setGameState((prev) => ({
      ...prev,
      isDisplayPhase: false,
      isInputPhase: true,
    }));
  }, []);

  // Handle user input submission
  const handleInputSubmit = useCallback(
    (input: number[]) => {
      const engine = gameEngineRef.current;
      if (!engine || !gameState.isInputPhase) return;

      const engineState = engine.getState();
      if (!engineState.isActive) return;

      // Add input to game engine
      engine.clearUserInput();
      input.forEach((num) => engine.addUserInput(num));

      // Check if input matches the sequence
      const isCorrect =
        input.length === gameState.currentNumbers.length &&
        input.every((num, index) => num === gameState.currentNumbers[index]);

      if (!isCorrect) {
        // Wrong input - end game
        handleGameEnd(false);
        return;
      }

      // Correct input - handle sequence completion
      handleSequenceComplete();
    },
    [gameState]
  );

  // Handle input change (for real-time feedback)
  const handleInputChange = useCallback((input: number[]) => {
    setGameState((prev) => ({
      ...prev,
      userInput: input,
    }));
  }, []);

  // Handle successful sequence completion
  const handleSequenceComplete = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    const engineState = engine.getState();

    // Calculate score for this round
    const baseScore = 100;
    const levelBonus = engineState.level * 25;
    const lengthBonus = gameState.sequenceLength * 10;
    const speedBonus = Math.max(
      0,
      100 - Math.floor((Date.now() - engineState.startTime) / 100)
    );
    const roundScore = baseScore + levelBonus + lengthBonus + speedBonus;

    engine.addScore(roundScore);

    // Check if max level reached
    if (engineState.level >= DEFAULT_CONFIG.maxLevel) {
      handleGameEnd(true);
      return;
    }

    // Advance to next level
    engine.nextLevel();

    // Brief pause before next round
    displayTimeoutRef.current = window.setTimeout(() => {
      startNewRound();
    }, 2000);
  }, [startNewRound, gameState.sequenceLength]);

  // Handle game end
  const handleGameEnd = useCallback(
    (success: boolean) => {
      const engine = gameEngineRef.current;
      if (!engine) return;

      clearAllTimeouts();

      if (!success) {
        engine.addMistake();
      }

      try {
        const result = engine.endGame();

        setGameState((prev) => ({
          ...prev,
          isComplete: true,
          isInputPhase: false,
          isDisplayPhase: false,
          mistakes: result.mistakes,
          score: result.score,
        }));

        // Delay before calling completion callback
        setTimeout(() => {
          onGameComplete(result);
        }, 1500);
      } catch (error) {
        console.error("Error ending game:", error);
      }
    },
    [clearAllTimeouts, onGameComplete]
  );

  // Initialize game
  const initializeGame = useCallback(() => {
    const engine = gameEngineRef.current;
    if (!engine) return;

    try {
      engine.startGame();

      setGameState((prev) => ({
        ...prev,
        gameStarted: true,
        level: 1,
        score: 0,
        mistakes: 0,
        isComplete: false,
      }));

      // Start first round after brief delay
      displayTimeoutRef.current = window.setTimeout(() => {
        startNewRound();
      }, 1000);
    } catch (error) {
      console.error("Failed to initialize game:", error);
    }
  }, [startNewRound]);

  // Start game on mount
  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  // Handle restart
  const handleRestart = useCallback(() => {
    clearAllTimeouts();

    gameEngineRef.current?.destroy();
    const config = {
      ...DEFAULT_CONFIG,
      timePerItem: DIFFICULTY_SETTINGS[difficulty].timePerItem,
      sequenceStartLength: DIFFICULTY_SETTINGS[difficulty].startLength,
    };
    gameEngineRef.current = new GameEngine("number-recall", config);

    setGameState({
      currentNumbers: [],
      userInput: [],
      isDisplayPhase: false,
      isInputPhase: false,
      level: 1,
      score: 0,
      mistakes: 0,
      gameStarted: false,
      isComplete: false,
      displayTime: DIFFICULTY_SETTINGS[difficulty].timePerItem * 3,
      sequenceLength: DIFFICULTY_SETTINGS[difficulty].startLength,
    });

    initializeGame();
  }, [difficulty, initializeGame, clearAllTimeouts]);

  // Handle difficulty change
  const handleDifficultyChange = useCallback(
    (newDifficulty: "easy" | "medium" | "hard") => {
      if (gameState.isDisplayPhase || gameState.isInputPhase) return;

      setDifficulty(newDifficulty);
      handleRestart();
    },
    [gameState.isDisplayPhase, gameState.isInputPhase, handleRestart]
  );

  // Get game status message
  const getStatusMessage = () => {
    if (gameState.isComplete) {
      return `Game Over! Final Score: ${gameState.score}`;
    }
    if (gameState.isDisplayPhase) {
      return "Memorize these numbers!";
    }
    if (gameState.isInputPhase) {
      return "Enter the numbers in the correct order";
    }
    if (!gameState.gameStarted) {
      return "Get ready to test your number memory!";
    }
    return "Preparing next sequence...";
  };

  return (
    <div className={styles.numberRecall}>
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
            <span className={styles.statLabel}>Length:</span>
            <span className={styles.statValue}>{gameState.sequenceLength}</span>
          </div>
        </div>

        <div className={styles.gameControls}>
          <button
            onClick={handleRestart}
            className={styles.controlButton}
            disabled={gameState.isDisplayPhase || gameState.isInputPhase}
          >
            Restart
          </button>
          <button onClick={onGameExit} className={styles.controlButton}>
            Exit
          </button>
        </div>
      </div>

      {/* Difficulty Selection */}
      <div className={styles.difficultySelector}>
        <label className={styles.selectorLabel}>Difficulty:</label>
        <select
          value={difficulty}
          onChange={(e) =>
            handleDifficultyChange(e.target.value as "easy" | "medium" | "hard")
          }
          className={styles.selectorDropdown}
          disabled={gameState.isDisplayPhase || gameState.isInputPhase}
        >
          <option value="easy">Easy (2s per digit)</option>
          <option value="medium">Medium (1.5s per digit)</option>
          <option value="hard">Hard (1s per digit)</option>
        </select>
      </div>

      {/* Game Status */}
      <div className={styles.gameMessage}>
        <p>{getStatusMessage()}</p>
      </div>

      {/* Game Area */}
      <div className={styles.gameArea}>
        {/* Number Display Phase */}
        {gameState.isDisplayPhase && (
          <NumberDisplay
            numbers={gameState.currentNumbers}
            displayTime={gameState.displayTime}
            isVisible={gameState.isDisplayPhase}
            onDisplayComplete={handleDisplayComplete}
            size="large"
            animationSpeed="normal"
          />
        )}

        {/* Number Input Phase */}
        {gameState.isInputPhase && (
          <NumberInput
            expectedLength={gameState.sequenceLength}
            onSubmit={handleInputSubmit}
            onInputChange={handleInputChange}
            isVisible={gameState.isInputPhase}
            disabled={gameState.isComplete}
            placeholder={`Enter ${gameState.sequenceLength} digits...`}
            showValidation={true}
            autoFocus={true}
            size="large"
          />
        )}

        {/* Game Complete State */}
        {gameState.isComplete && (
          <div className={styles.gameComplete}>
            <h2>Game Complete!</h2>
            <div className={styles.finalStats}>
              <div className={styles.finalStat}>
                <span className={styles.finalStatLabel}>Final Score:</span>
                <span className={styles.finalStatValue}>{gameState.score}</span>
              </div>
              <div className={styles.finalStat}>
                <span className={styles.finalStatLabel}>Highest Level:</span>
                <span className={styles.finalStatValue}>{gameState.level}</span>
              </div>
              <div className={styles.finalStat}>
                <span className={styles.finalStatLabel}>Longest Sequence:</span>
                <span className={styles.finalStatValue}>
                  {gameState.sequenceLength}
                </span>
              </div>
            </div>
            <button onClick={handleRestart} className={styles.playAgainButton}>
              Play Again
            </button>
          </div>
        )}

        {/* Waiting State */}
        {!gameState.isDisplayPhase &&
          !gameState.isInputPhase &&
          !gameState.isComplete &&
          gameState.gameStarted && (
            <div className={styles.waitingState}>
              <div className={styles.loadingSpinner}></div>
              <p>Preparing next sequence...</p>
            </div>
          )}
      </div>

      {/* Debug Info (development only) */}
      {import.meta.env.DEV && gameState.currentNumbers.length > 0 && (
        <div className={styles.debugInfo}>
          <p>Sequence: {gameState.currentNumbers.join(" ")}</p>
          <p>User Input: {gameState.userInput.join(" ")}</p>
          <p>Display Time: {gameState.displayTime}ms</p>
        </div>
      )}
    </div>
  );
};

export default NumberRecall;
