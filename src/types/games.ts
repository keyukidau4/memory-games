// Game-specific type definitions

export interface Card {
  id: string;
  imageId: string;
  isFlipped: boolean;
  isMatched: boolean;
  position: { row: number; col: number };
}

export interface SequenceItem {
  id: string;
  value: string | number | Color;
  timestamp: number;
  duration: number;
}

export interface SoundItem {
  id: string;
  frequency: number;
  duration: number;
  waveform: 'sine' | 'square' | 'triangle';
}

export interface Color {
  id: string;
  name: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
}

export interface Position {
  row: number;
  col: number;
}

export interface PatternItem {
  id: string;
  position: Position;
  timestamp: number;
  duration: number;
}

export interface WordItem {
  id: string;
  word: string;
  category?: string;
  difficulty: number;
}

export interface NumberSequence {
  id: string;
  digits: number[];
  length: number;
  displayTime: number;
}