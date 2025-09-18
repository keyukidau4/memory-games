import type { SoundItem } from '../types/games';

export class AudioService {
  private audioContext: AudioContext | null = null;
  private isInitialized = false;
  private masterVolume = 0.3;

  constructor() {
    this.initializeAudioContext();
  }

  private initializeAudioContext(): void {
    try {
      // Create AudioContext with fallback for older browsers
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContextClass();
      this.isInitialized = true;
    } catch (error) {
      console.warn('Web Audio API not supported:', error);
      this.isInitialized = false;
    }
  }

  public async resumeContext(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  public isSupported(): boolean {
    return this.isInitialized && this.audioContext !== null;
  }

  public async playSound(soundItem: SoundItem): Promise<void> {
    if (!this.isSupported() || !this.audioContext) {
      throw new Error('Audio context not available');
    }

    await this.resumeContext();

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Configure oscillator
    oscillator.type = soundItem.waveform;
    oscillator.frequency.setValueAtTime(soundItem.frequency, this.audioContext.currentTime);

    // Configure gain (volume envelope)
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(this.masterVolume, this.audioContext.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + soundItem.duration / 1000);

    // Start and stop oscillator
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + soundItem.duration / 1000);

    // Return promise that resolves when sound finishes
    return new Promise((resolve) => {
      oscillator.onended = () => resolve();
    });
  }

  public async playSequence(sounds: SoundItem[], gap: number = 200): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('Audio context not available');
    }

    for (let i = 0; i < sounds.length; i++) {
      await this.playSound(sounds[i]);
      if (i < sounds.length - 1) {
        await this.delay(gap);
      }
    }
  }

  public generateTone(frequency: number, duration: number = 500, waveform: 'sine' | 'square' | 'triangle' = 'sine'): SoundItem {
    return {
      id: `tone_${frequency}_${Date.now()}`,
      frequency,
      duration,
      waveform
    };
  }

  public generateSoundSet(count: number): SoundItem[] {
    const baseFrequencies = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
    const waveforms: ('sine' | 'square' | 'triangle')[] = ['sine', 'square', 'triangle'];
    const sounds: SoundItem[] = [];

    for (let i = 0; i < count; i++) {
      const frequency = baseFrequencies[i % baseFrequencies.length];
      const waveform = waveforms[Math.floor(i / baseFrequencies.length) % waveforms.length];
      
      sounds.push(this.generateTone(frequency, 400, waveform));
    }

    return sounds;
  }

  public setVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  public dispose(): void {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
      this.isInitialized = false;
    }
  }
}

// Singleton instance
export const audioService = new AudioService();