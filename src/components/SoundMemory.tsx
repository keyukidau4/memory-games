import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SoundButton } from './SoundButton';
import { GameEngine } from '../services/GameEngine';
import { SequenceGenerator } from '../services/SequenceGenerator';
import { audioService } from '../services/AudioService';
import type { GameResult, GameConfig, SequenceItem, SoundItem } from '../types';
import styles from '../styles/sound-memory.module.css';

interface SoundMemoryProps {
    onGameComplete: (result: GameResult) => void;
    onGameExit: () => void;
    initialSoundCount?: number;
}

interface SoundMemoryState {
    currentSequence: SequenceItem[];
    userInput: SoundItem[];
    availableSounds: SoundItem[];
    currentSequenceIndex: number;
    isPlayingSequence: boolean;
    isInputPhase: boolean;
    playingSoundId: string | undefined;
    level: number;
    score: number;
    mistakes: number;
    gameStarted: boolean;
    isComplete: boolean;
    audioSupported: boolean;
}

const DEFAULT_CONFIG: GameConfig = {
    initialLevel: 1,
    maxLevel: 15,
    timePerItem: 800,
    sequenceStartLength: 3,
    gridSize: { rows: 2, cols: 4 }, // 8 sounds total
    difficultyProgression: 'linear'
};

export const SoundMemory: React.FC<SoundMemoryProps> = ({
    onGameComplete,
    onGameExit,
    initialSoundCount = 8
}) => {
    const gameEngineRef = useRef<GameEngine | null>(null);
    const sequenceTimeoutRef = useRef<number | null>(null);
    const playbackTimeoutRef = useRef<number | null>(null);

    const [gameState, setGameState] = useState<SoundMemoryState>({
        currentSequence: [],
        userInput: [],
        availableSounds: [],
        currentSequenceIndex: 0,
        isPlayingSequence: false,
        isInputPhase: false,
        playingSoundId: undefined,
        level: 1,
        score: 0,
        mistakes: 0,
        gameStarted: false,
        isComplete: false,
        audioSupported: audioService.isSupported()
    });

    // Initialize game engine and sounds
    useEffect(() => {
        const config = { ...DEFAULT_CONFIG };
        gameEngineRef.current = new GameEngine('sound-memory', config);

        // Generate available sounds
        const sounds = audioService.generateSoundSet(initialSoundCount);
        setGameState(prev => ({
            ...prev,
            availableSounds: sounds
        }));

        return () => {
            gameEngineRef.current?.destroy();
            clearAllTimeouts();
        };
    }, [initialSoundCount]);

    // Clear all timeouts
    const clearAllTimeouts = useCallback(() => {
        if (sequenceTimeoutRef.current) {
            clearTimeout(sequenceTimeoutRef.current);
            sequenceTimeoutRef.current = null;
        }
        if (playbackTimeoutRef.current) {
            clearTimeout(playbackTimeoutRef.current);
            playbackTimeoutRef.current = null;
        }
    }, []);

    // Generate new sequence for current level
    const generateSequence = useCallback((level: number): SequenceItem[] => {
        const sequenceLength = SequenceGenerator.calculateSequenceLength('sound-memory', level);

        return SequenceGenerator.generateSequence({
            gameType: 'sound-memory',
            level,
            sequenceLength,
            availableSounds: gameState.availableSounds
        });
    }, [gameState.availableSounds]);

    // Start new round
    const startNewRound = useCallback(() => {
        const engine = gameEngineRef.current;
        if (!engine) return;

        const engineState = engine.getState();
        const newSequence = generateSequence(engineState.level);

        engine.updateSequence(newSequence.map(item => item.value));
        engine.clearUserInput();

        setGameState(prev => ({
            ...prev,
            currentSequence: newSequence,
            userInput: [],
            currentSequenceIndex: 0,
            isPlayingSequence: true,
            isInputPhase: false,
            playingSoundId: undefined,
            level: engineState.level,
            score: engineState.score
        }));

        // Start playing the sequence
        playSequence(newSequence);
    }, [generateSequence]);

    // Play sequence with timing
    const playSequence = useCallback(async (sequence: SequenceItem[]) => {
        if (!gameState.audioSupported) {
            // Skip to input phase if audio not supported
            setGameState(prev => ({
                ...prev,
                isPlayingSequence: false,
                isInputPhase: true
            }));
            return;
        }

        try {
            // Resume audio context if needed
            await audioService.resumeContext();

            for (let i = 0; i < sequence.length; i++) {
                const item = sequence[i];
                const sound = item.value as unknown as SoundItem;

                // Update UI to show current sound
                setGameState(prev => ({
                    ...prev,
                    playingSoundId: sound.id,
                    currentSequenceIndex: i
                }));

                // Play the sound
                await audioService.playSound(sound);

                // Clear playing indicator
                setGameState(prev => ({
                    ...prev,
                    playingSoundId: undefined
                }));

                // Add gap between sounds (except for the last one)
                if (i < sequence.length - 1) {
                    await new Promise(resolve => {
                        playbackTimeoutRef.current = window.setTimeout(resolve, 300);
                    });
                }
            }

            // Sequence complete, start input phase
            setGameState(prev => ({
                ...prev,
                isPlayingSequence: false,
                isInputPhase: true,
                playingSoundId: undefined
            }));

        } catch (error) {
            console.error('Error playing sequence:', error);
            // Fall back to input phase
            setGameState(prev => ({
                ...prev,
                isPlayingSequence: false,
                isInputPhase: true,
                playingSoundId: undefined
            }));
        }
    }, [gameState.audioSupported]);

    // Handle sound button click during input phase
    const handleSoundClick = useCallback((sound: SoundItem) => {
        const engine = gameEngineRef.current;
        if (!engine || !gameState.isInputPhase) return;

        const engineState = engine.getState();
        if (!engineState.isActive) return;

        const newUserInput = [...gameState.userInput, sound];
        const expectedSequence = gameState.currentSequence.map(item => item.value as unknown as SoundItem);
        const currentInputIndex = newUserInput.length - 1;

        // Add input to game engine
        engine.addUserInput(sound);

        // Check if current input is correct
        const expectedSound = expectedSequence[currentInputIndex];
        const isCorrect = sound.id === expectedSound.id;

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
        const levelBonus = engineState.level * 25; // Higher bonus for audio memory
        const sequenceBonus = gameState.currentSequence.length * 10;
        const speedBonus = Math.max(0, 75 - Math.floor((Date.now() - engineState.startTime) / 1000));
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
        if (gameState.availableSounds.length > 0) {
            initializeGame();
        }
    }, [initializeGame, gameState.availableSounds.length]);

    // Handle restart
    const handleRestart = useCallback(() => {
        clearAllTimeouts();

        gameEngineRef.current?.destroy();
        const config = { ...DEFAULT_CONFIG };
        gameEngineRef.current = new GameEngine('sound-memory', config);

        setGameState(prev => ({
            ...prev,
            currentSequence: [],
            userInput: [],
            currentSequenceIndex: 0,
            isPlayingSequence: false,
            isInputPhase: false,
            playingSoundId: undefined,
            level: 1,
            score: 0,
            mistakes: 0,
            gameStarted: false,
            isComplete: false
        }));

        initializeGame();
    }, [initializeGame, clearAllTimeouts]);

    // Get game status message
    const getStatusMessage = () => {
        if (!gameState.audioSupported) {
            return 'Audio not supported in this browser';
        }
        if (gameState.isComplete) {
            return `Game Over! Final Score: ${gameState.score}`;
        }
        if (gameState.isPlayingSequence) {
            return `Listen to the sequence... (${gameState.currentSequenceIndex + 1}/${gameState.currentSequence.length})`;
        }
        if (gameState.isInputPhase) {
            return `Repeat the sequence (${gameState.userInput.length}/${gameState.currentSequence.length})`;
        }
        if (!gameState.gameStarted) {
            return 'Get ready to listen!';
        }
        return 'Preparing next sequence...';
    };

    return (
        <div className={styles.soundMemory}>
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
                </div>

                <div className={styles.gameControls}>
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

            {/* Audio Support Warning */}
            {!gameState.audioSupported && (
                <div className={styles.audioWarning}>
                    <p>⚠️ Audio is not supported in this browser. The game may not work properly.</p>
                </div>
            )}

            {/* Game Status */}
            <div className={styles.gameMessage}>
                <p>{getStatusMessage()}</p>
            </div>

            {/* Sound Buttons Grid */}
            <div className={styles.gameArea}>
                <div className={styles.soundGrid}>
                    {gameState.availableSounds.map((sound) => (
                        <SoundButton
                            key={sound.id}
                            sound={sound}
                            isPlaying={gameState.playingSoundId === sound.id}
                            isDisabled={gameState.isComplete || gameState.isPlayingSequence || !gameState.isInputPhase}
                            onClick={gameState.isInputPhase ? handleSoundClick : undefined}
                            className={styles.soundButton}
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
                    <li>Listen carefully to the sequence of sounds</li>
                    <li>Click the sound buttons in the same order</li>
                    <li>Each level adds one more sound to remember</li>
                    <li>Make a mistake and the game ends!</li>
                </ol>
            </div>

            {/* Sequence Display (for debugging/reference) */}
            {process.env.NODE_ENV === 'development' && gameState.currentSequence.length > 0 && (
                <div className={styles.debugInfo}>
                    <p>Sequence: {gameState.currentSequence.map(item => (item.value as unknown as SoundItem).id).join(' → ')}</p>
                    <p>User Input: {gameState.userInput.map(sound => sound.id).join(' → ')}</p>
                </div>
            )}
        </div>
    );
};

export default SoundMemory;