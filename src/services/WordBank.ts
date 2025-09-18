import type { WordItem } from '../types';

export interface WordBankOptions {
  categories?: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  minLength?: number;
  maxLength?: number;
}

export class WordBank {
  private static readonly DEFAULT_WORDS: WordItem[] = [
    // Easy words (difficulty 1-2)
    { id: 'w1', word: 'cat', category: 'animals', difficulty: 1 },
    { id: 'w2', word: 'dog', category: 'animals', difficulty: 1 },
    { id: 'w3', word: 'sun', category: 'nature', difficulty: 1 },
    { id: 'w4', word: 'tree', category: 'nature', difficulty: 1 },
    { id: 'w5', word: 'book', category: 'objects', difficulty: 1 },
    { id: 'w6', word: 'car', category: 'transport', difficulty: 1 },
    { id: 'w7', word: 'house', category: 'places', difficulty: 1 },
    { id: 'w8', word: 'water', category: 'nature', difficulty: 1 },
    { id: 'w9', word: 'fire', category: 'nature', difficulty: 1 },
    { id: 'w10', word: 'bird', category: 'animals', difficulty: 1 },
    { id: 'w11', word: 'fish', category: 'animals', difficulty: 1 },
    { id: 'w12', word: 'moon', category: 'nature', difficulty: 1 },
    { id: 'w13', word: 'star', category: 'nature', difficulty: 1 },
    { id: 'w14', word: 'hand', category: 'body', difficulty: 1 },
    { id: 'w15', word: 'foot', category: 'body', difficulty: 1 },
    { id: 'w16', word: 'eye', category: 'body', difficulty: 1 },
    { id: 'w17', word: 'ear', category: 'body', difficulty: 1 },
    { id: 'w18', word: 'nose', category: 'body', difficulty: 1 },
    { id: 'w19', word: 'mouth', category: 'body', difficulty: 1 },
    { id: 'w20', word: 'head', category: 'body', difficulty: 1 },

    // Medium words (difficulty 2-3)
    { id: 'w21', word: 'elephant', category: 'animals', difficulty: 2 },
    { id: 'w22', word: 'mountain', category: 'nature', difficulty: 2 },
    { id: 'w23', word: 'computer', category: 'technology', difficulty: 2 },
    { id: 'w24', word: 'telephone', category: 'technology', difficulty: 2 },
    { id: 'w25', word: 'butterfly', category: 'animals', difficulty: 2 },
    { id: 'w26', word: 'rainbow', category: 'nature', difficulty: 2 },
    { id: 'w27', word: 'kitchen', category: 'places', difficulty: 2 },
    { id: 'w28', word: 'garden', category: 'places', difficulty: 2 },
    { id: 'w29', word: 'bicycle', category: 'transport', difficulty: 2 },
    { id: 'w30', word: 'airplane', category: 'transport', difficulty: 2 },
    { id: 'w31', word: 'sandwich', category: 'food', difficulty: 2 },
    { id: 'w32', word: 'chocolate', category: 'food', difficulty: 2 },
    { id: 'w33', word: 'umbrella', category: 'objects', difficulty: 2 },
    { id: 'w34', word: 'camera', category: 'objects', difficulty: 2 },
    { id: 'w35', word: 'guitar', category: 'music', difficulty: 2 },
    { id: 'w36', word: 'piano', category: 'music', difficulty: 2 },
    { id: 'w37', word: 'painting', category: 'art', difficulty: 2 },
    { id: 'w38', word: 'sculpture', category: 'art', difficulty: 2 },
    { id: 'w39', word: 'library', category: 'places', difficulty: 2 },
    { id: 'w40', word: 'hospital', category: 'places', difficulty: 2 },

    // Hard words (difficulty 3-4)
    { id: 'w41', word: 'rhinoceros', category: 'animals', difficulty: 3 },
    { id: 'w42', word: 'constellation', category: 'nature', difficulty: 3 },
    { id: 'w43', word: 'microscope', category: 'science', difficulty: 3 },
    { id: 'w44', word: 'telescope', category: 'science', difficulty: 3 },
    { id: 'w45', word: 'architecture', category: 'art', difficulty: 3 },
    { id: 'w46', word: 'philosophy', category: 'abstract', difficulty: 3 },
    { id: 'w47', word: 'democracy', category: 'abstract', difficulty: 3 },
    { id: 'w48', word: 'encyclopedia', category: 'objects', difficulty: 3 },
    { id: 'w49', word: 'refrigerator', category: 'appliances', difficulty: 3 },
    { id: 'w50', word: 'calculator', category: 'technology', difficulty: 3 },
    { id: 'w51', word: 'gymnasium', category: 'places', difficulty: 3 },
    { id: 'w52', word: 'laboratory', category: 'places', difficulty: 3 },
    { id: 'w53', word: 'submarine', category: 'transport', difficulty: 3 },
    { id: 'w54', word: 'helicopter', category: 'transport', difficulty: 3 },
    { id: 'w55', word: 'orchestra', category: 'music', difficulty: 3 },
    { id: 'w56', word: 'symphony', category: 'music', difficulty: 3 },
    { id: 'w57', word: 'mathematics', category: 'subjects', difficulty: 3 },
    { id: 'w58', word: 'geography', category: 'subjects', difficulty: 3 },
    { id: 'w59', word: 'psychology', category: 'subjects', difficulty: 3 },
    { id: 'w60', word: 'archaeology', category: 'subjects', difficulty: 3 },

    // Very hard words (difficulty 4-5)
    { id: 'w61', word: 'metamorphosis', category: 'science', difficulty: 4 },
    { id: 'w62', word: 'photosynthesis', category: 'science', difficulty: 4 },
    { id: 'w63', word: 'electromagnetic', category: 'science', difficulty: 4 },
    { id: 'w64', word: 'biodiversity', category: 'science', difficulty: 4 },
    { id: 'w65', word: 'consciousness', category: 'abstract', difficulty: 4 },
    { id: 'w66', word: 'entrepreneurship', category: 'business', difficulty: 4 },
    { id: 'w67', word: 'pharmaceutical', category: 'medicine', difficulty: 4 },
    { id: 'w68', word: 'anthropology', category: 'subjects', difficulty: 4 },
    { id: 'w69', word: 'meteorology', category: 'science', difficulty: 4 },
    { id: 'w70', word: 'crystallography', category: 'science', difficulty: 4 },
    { id: 'w71', word: 'incomprehensible', category: 'abstract', difficulty: 5 },
    { id: 'w72', word: 'extraterrestrial', category: 'science', difficulty: 5 },
    { id: 'w73', word: 'interdisciplinary', category: 'abstract', difficulty: 5 },
    { id: 'w74', word: 'psychoanalysis', category: 'psychology', difficulty: 5 },
    { id: 'w75', word: 'thermodynamics', category: 'science', difficulty: 5 },
    { id: 'w76', word: 'neuroscience', category: 'science', difficulty: 4 },
    { id: 'w77', word: 'biotechnology', category: 'science', difficulty: 4 },
    { id: 'w78', word: 'nanotechnology', category: 'science', difficulty: 4 },
    { id: 'w79', word: 'sustainability', category: 'environment', difficulty: 4 },
    { id: 'w80', word: 'globalization', category: 'abstract', difficulty: 4 },

    // Additional themed words
    { id: 'w81', word: 'adventure', category: 'abstract', difficulty: 2 },
    { id: 'w82', word: 'friendship', category: 'abstract', difficulty: 2 },
    { id: 'w83', word: 'happiness', category: 'emotions', difficulty: 2 },
    { id: 'w84', word: 'courage', category: 'emotions', difficulty: 2 },
    { id: 'w85', word: 'wisdom', category: 'abstract', difficulty: 2 },
    { id: 'w86', word: 'creativity', category: 'abstract', difficulty: 3 },
    { id: 'w87', word: 'imagination', category: 'abstract', difficulty: 3 },
    { id: 'w88', word: 'inspiration', category: 'abstract', difficulty: 3 },
    { id: 'w89', word: 'determination', category: 'emotions', difficulty: 3 },
    { id: 'w90', word: 'perseverance', category: 'emotions', difficulty: 3 },
    { id: 'w91', word: 'serendipity', category: 'abstract', difficulty: 4 },
    { id: 'w92', word: 'melancholy', category: 'emotions', difficulty: 4 },
    { id: 'w93', word: 'euphoria', category: 'emotions', difficulty: 4 },
    { id: 'w94', word: 'nostalgia', category: 'emotions', difficulty: 3 },
    { id: 'w95', word: 'tranquility', category: 'emotions', difficulty: 3 },
    { id: 'w96', word: 'magnificent', category: 'descriptive', difficulty: 3 },
    { id: 'w97', word: 'extraordinary', category: 'descriptive', difficulty: 4 },
    { id: 'w98', word: 'phenomenal', category: 'descriptive', difficulty: 4 },
    { id: 'w99', word: 'spectacular', category: 'descriptive', difficulty: 3 },
    { id: 'w100', word: 'remarkable', category: 'descriptive', difficulty: 3 }
  ];

  private wordBank: WordItem[];

  constructor(customWords?: WordItem[]) {
    this.wordBank = customWords || [...WordBank.DEFAULT_WORDS];
  }

  /**
   * Gets words from the bank based on specified options
   */
  public getWords(options: WordBankOptions = {}): WordItem[] {
    let filteredWords = [...this.wordBank];

    // Filter by categories
    if (options.categories && options.categories.length > 0) {
      filteredWords = filteredWords.filter(word => 
        word.category && options.categories!.includes(word.category)
      );
    }

    // Filter by difficulty
    if (options.difficulty) {
      const difficultyRange = this.getDifficultyRange(options.difficulty);
      filteredWords = filteredWords.filter(word => 
        word.difficulty >= difficultyRange.min && word.difficulty <= difficultyRange.max
      );
    }

    // Filter by word length
    if (options.minLength) {
      filteredWords = filteredWords.filter(word => word.word.length >= options.minLength!);
    }
    if (options.maxLength) {
      filteredWords = filteredWords.filter(word => word.word.length <= options.maxLength!);
    }

    return filteredWords;
  }

  /**
   * Gets a random selection of words
   */
  public getRandomWords(count: number, options: WordBankOptions = {}): WordItem[] {
    const availableWords = this.getWords(options);
    
    if (availableWords.length < count) {
      throw new Error(`Not enough words available. Requested: ${count}, Available: ${availableWords.length}`);
    }

    return this.shuffleArray(availableWords).slice(0, count);
  }

  /**
   * Gets words for selection mode (includes correct words + distractors)
   */
  public getSelectionWords(correctWords: WordItem[], distractorCount: number = 8): string[] {
    const correctWordStrings = correctWords.map(w => w.word);
    const allWords = this.wordBank.map(w => w.word);
    
    // Get distractors that aren't in the correct words
    const distractors = allWords
      .filter(word => !correctWordStrings.includes(word))
      .sort(() => Math.random() - 0.5)
      .slice(0, distractorCount);
    
    // Combine and shuffle
    const selectionWords = [...correctWordStrings, ...distractors];
    return this.shuffleArray(selectionWords);
  }

  /**
   * Gets all available categories
   */
  public getCategories(): string[] {
    const categories = new Set<string>();
    this.wordBank.forEach(word => {
      if (word.category) {
        categories.add(word.category);
      }
    });
    return Array.from(categories).sort();
  }

  /**
   * Gets words by specific category
   */
  public getWordsByCategory(category: string): WordItem[] {
    return this.wordBank.filter(word => word.category === category);
  }

  /**
   * Gets words by difficulty level
   */
  public getWordsByDifficulty(difficulty: number): WordItem[] {
    return this.wordBank.filter(word => word.difficulty === difficulty);
  }

  /**
   * Adds custom words to the bank
   */
  public addWords(words: WordItem[]): void {
    // Check for duplicate IDs
    const existingIds = new Set(this.wordBank.map(w => w.id));
    const newWords = words.filter(word => !existingIds.has(word.id));
    
    this.wordBank.push(...newWords);
  }

  /**
   * Removes words from the bank
   */
  public removeWords(wordIds: string[]): void {
    this.wordBank = this.wordBank.filter(word => !wordIds.includes(word.id));
  }

  /**
   * Gets the total number of words in the bank
   */
  public getWordCount(): number {
    return this.wordBank.length;
  }

  /**
   * Validates if enough words are available for a game
   */
  public canGenerateSequence(count: number, options: WordBankOptions = {}): boolean {
    const availableWords = this.getWords(options);
    return availableWords.length >= count;
  }

  /**
   * Gets statistics about the word bank
   */
  public getStatistics(): {
    totalWords: number;
    categoryCounts: Record<string, number>;
    difficultyCounts: Record<number, number>;
    averageWordLength: number;
  } {
    const categoryCounts: Record<string, number> = {};
    const difficultyCounts: Record<number, number> = {};
    let totalLength = 0;

    this.wordBank.forEach(word => {
      // Count categories
      if (word.category) {
        categoryCounts[word.category] = (categoryCounts[word.category] || 0) + 1;
      }
      
      // Count difficulties
      difficultyCounts[word.difficulty] = (difficultyCounts[word.difficulty] || 0) + 1;
      
      // Sum word lengths
      totalLength += word.word.length;
    });

    return {
      totalWords: this.wordBank.length,
      categoryCounts,
      difficultyCounts,
      averageWordLength: totalLength / this.wordBank.length
    };
  }

  private getDifficultyRange(difficulty: 'easy' | 'medium' | 'hard'): { min: number; max: number } {
    switch (difficulty) {
      case 'easy':
        return { min: 1, max: 2 };
      case 'medium':
        return { min: 2, max: 3 };
      case 'hard':
        return { min: 3, max: 5 };
      default:
        return { min: 1, max: 5 };
    }
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

// Export a default instance
export const defaultWordBank = new WordBank();