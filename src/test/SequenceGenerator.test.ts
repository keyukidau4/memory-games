import { describe, it, expect, vi } from 'vitest';
import { SequenceGenerator, SequenceGeneratorOptions } from '../services/SequenceGenerator';
import { GameType, Color, SoundItem, WordItem } from '../types';

describe('SequenceGenerator', () => {

  describe('generateSequence', () => {
    it('should generate sequence-memory sequences correctly', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'sequence-memory',
        level: 1,
        sequenceLength: 3,
        gridSize: { rows: 3, cols: 3 }
      };

      const sequence = SequenceGenerator.generateSequence(options);

      expect(sequence).toHaveLength(3);
      expect(sequence[0]).toMatchObject({
        id: 'btn-0',
        value: expect.any(String),
        timestamp: expect.any(Number),
        duration: expect.any(Number)
      });
    });

    it('should generate color-sequence sequences correctly', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'color-sequence',
        level: 1,
        sequenceLength: 4
      };

      const sequence = SequenceGenerator.generateSequence(options);

      expect(sequence).toHaveLength(4);
      expect(sequence[0]).toMatchObject({
        id: 'color-0',
        value: expect.objectContaining({
          id: expect.any(String),
          name: expect.any(String),
          hex: expect.any(String)
        }),
        timestamp: expect.any(Number),
        duration: expect.any(Number)
      });
    });

    it('should generate sound-memory sequences correctly', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'sound-memory',
        level: 1,
        sequenceLength: 3
      };

      const sequence = SequenceGenerator.generateSequence(options);

      expect(sequence).toHaveLength(3);
      expect(sequence[0]).toMatchObject({
        id: 'sound-0',
        value: expect.objectContaining({
          id: expect.any(String),
          frequency: expect.any(Number),
          duration: expect.any(Number),
          waveform: expect.any(String)
        }),
        timestamp: expect.any(Number),
        duration: expect.any(Number)
      });
    });

    it('should generate pattern-tap sequences correctly', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'pattern-tap',
        level: 1,
        sequenceLength: 3,
        gridSize: { rows: 4, cols: 4 }
      };

      const sequence = SequenceGenerator.generateSequence(options);

      expect(sequence).toHaveLength(3);
      expect(sequence[0]).toMatchObject({
        id: 'pattern-0',
        value: expect.objectContaining({
          row: expect.any(Number),
          col: expect.any(Number)
        }),
        timestamp: expect.any(Number),
        duration: expect.any(Number)
      });
    });

    it('should throw error for unsupported game type', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'memory-match' as GameType,
        level: 1,
        sequenceLength: 3
      };

      expect(() => SequenceGenerator.generateSequence(options)).toThrow('Unsupported game type: memory-match');
    });
  });

  describe('generateNumberSequence', () => {
    it('should generate number sequence with correct length', () => {
      const sequence = SequenceGenerator.generateNumberSequence(5, 1);

      expect(sequence.digits).toHaveLength(5);
      expect(sequence.length).toBe(5);
      expect(sequence.id).toMatch(/^number-seq-\d+$/);
      expect(sequence.displayTime).toBeGreaterThan(0);
    });

    it('should generate digits between 0-9', () => {
      vi.spyOn(Math, 'random')
        .mockReturnValueOnce(0.1)  // Should give digit 1
        .mockReturnValueOnce(0.9)  // Should give digit 9
        .mockReturnValueOnce(0.0); // Should give digit 0

      const sequence = SequenceGenerator.generateNumberSequence(3, 1);

      expect(sequence.digits).toEqual([1, 9, 0]);
    });

    it('should adjust display time based on level', () => {
      const level1Sequence = SequenceGenerator.generateNumberSequence(3, 1);
      const level5Sequence = SequenceGenerator.generateNumberSequence(3, 5);

      expect(level5Sequence.displayTime).toBeLessThan(level1Sequence.displayTime);
    });

    it('should have minimum display time threshold', () => {
      const highLevelSequence = SequenceGenerator.generateNumberSequence(3, 20);

      expect(highLevelSequence.displayTime).toBeGreaterThanOrEqual(300 * 3); // 300ms minimum per digit
    });
  });

  describe('generateWordSequence', () => {
    const mockWordBank: WordItem[] = [
      { id: '1', word: 'cat', difficulty: 1 },
      { id: '2', word: 'dog', difficulty: 1 },
      { id: '3', word: 'elephant', difficulty: 3 },
      { id: '4', word: 'butterfly', difficulty: 4 },
      { id: '5', word: 'house', difficulty: 2 },
      { id: '6', word: 'computer', difficulty: 3 }
    ];

    it('should generate word sequence with correct count', () => {
      const sequence = SequenceGenerator.generateWordSequence(mockWordBank, 3, 1);

      expect(sequence).toHaveLength(3);
      expect(sequence.every(word => mockWordBank.includes(word))).toBe(true);
    });

    it('should filter words by difficulty based on level', () => {
      const sequence = SequenceGenerator.generateWordSequence(mockWordBank, 2, 1);

      // Level 1 should only include words with difficulty <= 3
      expect(sequence.every(word => word.difficulty <= 3)).toBe(true);
    });

    it('should throw error if word bank is too small', () => {
      const smallWordBank = [{ id: '1', word: 'cat', difficulty: 1 }];

      expect(() => SequenceGenerator.generateWordSequence(smallWordBank, 3, 1))
        .toThrow('Word bank too small for requested sequence length');
    });

    it('should fall back to all words if filtered set is too small', () => {
      const sequence = SequenceGenerator.generateWordSequence(mockWordBank, 5, 1);

      expect(sequence).toHaveLength(5);
    });
  });

  describe('calculateSequenceLength', () => {
    it('should calculate linear progression correctly', () => {
      const length1 = SequenceGenerator.calculateSequenceLength('sequence-memory', 1, 'linear');
      const length3 = SequenceGenerator.calculateSequenceLength('sequence-memory', 3, 'linear');
      const length5 = SequenceGenerator.calculateSequenceLength('sequence-memory', 5, 'linear');

      expect(length3).toBeGreaterThan(length1);
      expect(length5).toBeGreaterThan(length3);
    });

    it('should calculate exponential progression correctly', () => {
      const length1 = SequenceGenerator.calculateSequenceLength('sequence-memory', 1, 'exponential');
      const length4 = SequenceGenerator.calculateSequenceLength('sequence-memory', 4, 'exponential');

      expect(length4).toBeGreaterThan(length1);
    });

    it('should use different base lengths for different game types', () => {
      const sequenceLength = SequenceGenerator.calculateSequenceLength('sequence-memory', 1);
      const wordLength = SequenceGenerator.calculateSequenceLength('word-memory', 1);

      expect(wordLength).toBeGreaterThan(sequenceLength);
    });
  });

  describe('calculateItemTiming', () => {
    it('should decrease timing with higher levels', () => {
      const timing1 = SequenceGenerator.calculateItemTiming(1);
      const timing5 = SequenceGenerator.calculateItemTiming(5);

      expect(timing5).toBeLessThan(timing1);
    });

    it('should respect minimum timing threshold', () => {
      const highLevelTiming = SequenceGenerator.calculateItemTiming(20);

      expect(highLevelTiming).toBeGreaterThanOrEqual(200);
    });

    it('should use custom base time when provided', () => {
      const customTiming = SequenceGenerator.calculateItemTiming(1, 2000);

      expect(customTiming).toBeGreaterThan(1000);
    });
  });

  describe('sequence randomization', () => {
    it('should generate different sequences on multiple calls', () => {
      vi.restoreAllMocks(); // Use real random for this test

      const options: SequenceGeneratorOptions = {
        gameType: 'color-sequence',
        level: 1,
        sequenceLength: 5
      };

      const sequence1 = SequenceGenerator.generateSequence(options);
      const sequence2 = SequenceGenerator.generateSequence(options);

      // Sequences should be different (very low probability of being identical)
      const sequence1Values = sequence1.map(item => JSON.stringify(item.value));
      const sequence2Values = sequence2.map(item => JSON.stringify(item.value));
      
      expect(sequence1Values).not.toEqual(sequence2Values);
    });

    it('should not repeat positions in pattern sequences', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'pattern-tap',
        level: 1,
        sequenceLength: 8,
        gridSize: { rows: 3, cols: 3 }
      };

      const sequence = SequenceGenerator.generateSequence(options);
      const positions = sequence.map(item => JSON.stringify(item.value));
      const uniquePositions = new Set(positions);

      expect(uniquePositions.size).toBe(Math.min(8, 9)); // Max 9 positions in 3x3 grid
    });
  });

  describe('timing and progression', () => {
    it('should generate sequences with proper timing intervals', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'sequence-memory',
        level: 1,
        sequenceLength: 3
      };

      const sequence = SequenceGenerator.generateSequence(options);

      expect(sequence[0].timestamp).toBe(0);
      expect(sequence[1].timestamp).toBeGreaterThan(sequence[0].timestamp);
      expect(sequence[2].timestamp).toBeGreaterThan(sequence[1].timestamp);
    });

    it('should adjust timing based on level for faster gameplay at higher levels', () => {
      const level1Options: SequenceGeneratorOptions = {
        gameType: 'sequence-memory',
        level: 1,
        sequenceLength: 2
      };

      const level5Options: SequenceGeneratorOptions = {
        gameType: 'sequence-memory',
        level: 5,
        sequenceLength: 2
      };

      const level1Sequence = SequenceGenerator.generateSequence(level1Options);
      const level5Sequence = SequenceGenerator.generateSequence(level5Options);

      const level1Interval = level1Sequence[1].timestamp - level1Sequence[0].timestamp;
      const level5Interval = level5Sequence[1].timestamp - level5Sequence[0].timestamp;

      expect(level5Interval).toBeLessThan(level1Interval);
    });
  });

  describe('custom options', () => {
    it('should use custom colors when provided', () => {
      const customColors: Color[] = [
        { id: 'custom1', name: 'Custom Red', hex: '#FF0000', rgb: { r: 255, g: 0, b: 0 } },
        { id: 'custom2', name: 'Custom Blue', hex: '#0000FF', rgb: { r: 0, g: 0, b: 255 } }
      ];

      const options: SequenceGeneratorOptions = {
        gameType: 'color-sequence',
        level: 1,
        sequenceLength: 2,
        availableColors: customColors
      };

      const sequence = SequenceGenerator.generateSequence(options);
      const usedColors = sequence.map(item => (item.value as Color).id);

      expect(usedColors.every(colorId => ['custom1', 'custom2'].includes(colorId))).toBe(true);
    });

    it('should use custom sounds when provided', () => {
      const customSounds: SoundItem[] = [
        { id: 'custom1', frequency: 100, duration: 300, waveform: 'square' },
        { id: 'custom2', frequency: 200, duration: 400, waveform: 'triangle' }
      ];

      const options: SequenceGeneratorOptions = {
        gameType: 'sound-memory',
        level: 1,
        sequenceLength: 2,
        availableSounds: customSounds
      };

      const sequence = SequenceGenerator.generateSequence(options);
      const usedSounds = sequence.map(item => (item.value as SoundItem).id);

      expect(usedSounds.every(soundId => ['custom1', 'custom2'].includes(soundId))).toBe(true);
    });

    it('should respect custom grid sizes', () => {
      const options: SequenceGeneratorOptions = {
        gameType: 'pattern-tap',
        level: 1,
        sequenceLength: 3,
        gridSize: { rows: 2, cols: 2 }
      };

      const sequence = SequenceGenerator.generateSequence(options);
      
      sequence.forEach(item => {
        const position = item.value as { row: number; col: number };
        expect(position.row).toBeGreaterThanOrEqual(0);
        expect(position.row).toBeLessThan(2);
        expect(position.col).toBeGreaterThanOrEqual(0);
        expect(position.col).toBeLessThan(2);
      });
    });
  });
});