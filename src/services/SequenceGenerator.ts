import type { 
  SequenceItem, 
  SoundItem, 
  Color, 
  NumberSequence, 
  WordItem,
  Position,
  GameType,
} from '../types';

export interface SequenceGeneratorOptions {
  gameType: GameType;
  level: number;
  sequenceLength: number;
  gridSize?: { rows: number; cols: number };
  availableColors?: Color[];
  availableSounds?: SoundItem[];
  wordBank?: WordItem[];
  difficulty?: 'easy' | 'medium' | 'hard';
}

export class SequenceGenerator {
  private static readonly DEFAULT_COLORS: Color[] = [
    { id: 'red', name: 'Red', hex: '#FF0000', rgb: { r: 255, g: 0, b: 0 } },
    { id: 'blue', name: 'Blue', hex: '#0000FF', rgb: { r: 0, g: 0, b: 255 } },
    { id: 'green', name: 'Green', hex: '#00FF00', rgb: { r: 0, g: 255, b: 0 } },
    { id: 'yellow', name: 'Yellow', hex: '#FFFF00', rgb: { r: 255, g: 255, b: 0 } },
    { id: 'purple', name: 'Purple', hex: '#800080', rgb: { r: 128, g: 0, b: 128 } },
    { id: 'orange', name: 'Orange', hex: '#FFA500', rgb: { r: 255, g: 165, b: 0 } },
    { id: 'pink', name: 'Pink', hex: '#FFC0CB', rgb: { r: 255, g: 192, b: 203 } },
    { id: 'cyan', name: 'Cyan', hex: '#00FFFF', rgb: { r: 0, g: 255, b: 255 } }
  ];

  private static readonly DEFAULT_SOUNDS: SoundItem[] = [
    { id: 'tone1', frequency: 261.63, duration: 500, waveform: 'sine' }, // C4
    { id: 'tone2', frequency: 293.66, duration: 500, waveform: 'sine' }, // D4
    { id: 'tone3', frequency: 329.63, duration: 500, waveform: 'sine' }, // E4
    { id: 'tone4', frequency: 349.23, duration: 500, waveform: 'sine' }, // F4
    { id: 'tone5', frequency: 392.00, duration: 500, waveform: 'sine' }, // G4
    { id: 'tone6', frequency: 440.00, duration: 500, waveform: 'sine' }, // A4
    { id: 'tone7', frequency: 493.88, duration: 500, waveform: 'sine' }, // B4
    { id: 'tone8', frequency: 523.25, duration: 500, waveform: 'sine' }  // C5
  ];

  /**
   * Generates a sequence based on the game type and options
   */
  public static generateSequence(options: SequenceGeneratorOptions): SequenceItem[] {
    switch (options.gameType) {
      case 'sequence-memory':
        return this.generateButtonSequence(options);
      case 'color-sequence':
        return this.generateColorSequence(options);
      case 'sound-memory':
        return this.generateSoundSequence(options);
      case 'pattern-tap':
        return this.generatePatternSequence(options);
      default:
        throw new Error(`Unsupported game type: ${options.gameType}`);
    }
  }

  /**
   * Generates a number sequence for Number Recall game
   */
  public static generateNumberSequence(length: number, level: number): NumberSequence {
    const digits: number[] = [];
    
    for (let i = 0; i < length; i++) {
      digits.push(Math.floor(Math.random() * 10));
    }

    // Calculate display time based on difficulty progression
    const baseTime = 1000; // 1 second per digit at level 1
    const timeReduction = Math.min(level * 50, 500); // Reduce time as level increases
    const displayTime = Math.max(baseTime - timeReduction, 300); // Minimum 300ms per digit

    return {
      id: `number-seq-${Date.now()}`,
      digits,
      length,
      displayTime: displayTime * length
    };
  }

  /**
   * Generates a word sequence for Word Memory game
   */
  public static generateWordSequence(
    wordBank: WordItem[], 
    count: number, 
    level: number
  ): WordItem[] {
    if (wordBank.length < count) {
      throw new Error('Word bank too small for requested sequence length');
    }

    // Filter words by difficulty based on level
    const maxDifficulty = Math.min(level + 2, 5); // Scale difficulty with level
    const availableWords = wordBank.filter(word => word.difficulty <= maxDifficulty);
    
    if (availableWords.length < count) {
      // Fall back to all words if filtered set is too small
      return this.shuffleArray([...wordBank]).slice(0, count);
    }

    return this.shuffleArray([...availableWords]).slice(0, count);
  }

  /**
   * Calculates the next sequence length based on current level and difficulty progression
   */
  public static calculateSequenceLength(
    gameType: GameType, 
    level: number, 
    progression: 'linear' | 'exponential' = 'linear'
  ): number {
    const baseLength = this.getBaseSequenceLength(gameType);
    
    if (progression === 'exponential') {
      return baseLength + Math.floor(Math.log2(level + 1));
    }
    
    // Linear progression
    return baseLength + Math.floor(level / 2);
  }

  /**
   * Generates difficulty-adjusted timing for sequence items
   */
  public static calculateItemTiming(level: number, baseTime: number = 1000): number {
    const speedIncrease = Math.min(level * 50, 400); // Max 400ms reduction
    return Math.max(baseTime - speedIncrease, 200); // Minimum 200ms
  }

  private static generateButtonSequence(options: SequenceGeneratorOptions): SequenceItem[] {
    const { sequenceLength, gridSize = { rows: 3, cols: 3 }, level } = options;
    const sequence: SequenceItem[] = [];
    const totalButtons = gridSize.rows * gridSize.cols;
    const itemTiming = this.calculateItemTiming(level);

    for (let i = 0; i < sequenceLength; i++) {
      const buttonIndex = Math.floor(Math.random() * totalButtons);
      const row = Math.floor(buttonIndex / gridSize.cols);
      const col = buttonIndex % gridSize.cols;
      
      sequence.push({
        id: `btn-${i}`,
        value: `${row}-${col}`,
        timestamp: i * itemTiming,
        duration: itemTiming * 0.8 // 80% of timing for visual feedback
      });
    }

    return sequence;
  }

  private static generateColorSequence(options: SequenceGeneratorOptions): SequenceItem[] {
    const { sequenceLength, availableColors = this.DEFAULT_COLORS, level } = options;
    const sequence: SequenceItem[] = [];
    const itemTiming = this.calculateItemTiming(level);

    for (let i = 0; i < sequenceLength; i++) {
      const randomColor = availableColors[Math.floor(Math.random() * availableColors.length)];
      
      sequence.push({
        id: `color-${i}`,
        value: randomColor,
        timestamp: i * itemTiming,
        duration: itemTiming * 0.8
      });
    }

    return sequence;
  }

  private static generateSoundSequence(options: SequenceGeneratorOptions): SequenceItem[] {
    const { sequenceLength, availableSounds = this.DEFAULT_SOUNDS, level } = options;
    const sequence: SequenceItem[] = [];
    const itemTiming = this.calculateItemTiming(level, 800); // Slightly faster for audio

    for (let i = 0; i < sequenceLength; i++) {
      const randomSound = availableSounds[Math.floor(Math.random() * availableSounds.length)];
      
      sequence.push({
        id: `sound-${i}`,
        value: randomSound,
        timestamp: i * itemTiming,
        duration: randomSound.duration
      });
    }

    return sequence;
  }

  private static generatePatternSequence(options: SequenceGeneratorOptions): SequenceItem[] {
    const { sequenceLength, gridSize = { rows: 4, cols: 4 }, level } = options;
    const sequence: SequenceItem[] = [];
    const usedPositions = new Set<string>();
    const itemTiming = this.calculateItemTiming(level);

    for (let i = 0; i < sequenceLength; i++) {
      let position: Position;
      let positionKey: string;
      
      // Ensure no duplicate positions in the sequence
      do {
        position = {
          row: Math.floor(Math.random() * gridSize.rows),
          col: Math.floor(Math.random() * gridSize.cols)
        };
        positionKey = `${position.row}-${position.col}`;
      } while (usedPositions.has(positionKey) && usedPositions.size < gridSize.rows * gridSize.cols);
      
      usedPositions.add(positionKey);
      
      sequence.push({
        id: `pattern-${i}`,
        value: position,
        timestamp: i * itemTiming,
        duration: itemTiming * 0.8
      });
    }

    return sequence;
  }

  private static getBaseSequenceLength(gameType: GameType): number {
    switch (gameType) {
      case 'sequence-memory':
        return 3;
      case 'color-sequence':
        return 3;
      case 'sound-memory':
        return 3;
      case 'pattern-tap':
        return 3;
      case 'number-recall':
        return 3;
      case 'word-memory':
        return 5;
      default:
        return 3;
    }
  }

  private static shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}