import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AudioService } from '../services/AudioService';
import { SoundItem } from '../types/games';

// Mock Web Audio API
const mockOscillator = {
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  frequency: { setValueAtTime: vi.fn() },
  type: 'sine' as OscillatorType,
  onended: null as (() => void) | null
};

const mockGainNode = {
  connect: vi.fn(),
  gain: {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn()
  }
};

const mockAudioContext = {
  createOscillator: vi.fn(() => mockOscillator),
  createGain: vi.fn(() => mockGainNode),
  destination: {},
  currentTime: 0,
  state: 'running' as AudioContextState,
  resume: vi.fn().mockResolvedValue(undefined),
  close: vi.fn().mockResolvedValue(undefined)
};

// Mock global AudioContext
Object.defineProperty(window, 'AudioContext', {
  writable: true,
  value: vi.fn(() => mockAudioContext)
});

describe('AudioService', () => {
  let audioService: AudioService;
  let testSound: SoundItem;

  beforeEach(() => {
    vi.clearAllMocks();
    audioService = new AudioService();
    testSound = {
      id: 'test-sound',
      frequency: 440,
      duration: 500,
      waveform: 'sine'
    };
  });

  afterEach(() => {
    audioService.dispose();
  });

  describe('initialization', () => {
    it('should initialize audio context successfully', () => {
      expect(audioService.isSupported()).toBe(true);
    });

    it('should handle audio context creation failure gracefully', () => {
      // Mock AudioContext constructor to throw
      const originalAudioContext = window.AudioContext;
      (window as any).AudioContext = vi.fn(() => {
        throw new Error('AudioContext not supported');
      });

      const failingService = new AudioService();
      expect(failingService.isSupported()).toBe(false);

      // Restore original
      window.AudioContext = originalAudioContext;
    });
  });

  describe('playSound', () => {
    it('should play a sound with correct parameters', async () => {
      // Mock oscillator.onended to resolve immediately
      mockOscillator.onended = null;
      const playPromise = audioService.playSound(testSound);
      
      // Simulate oscillator ending immediately
      setTimeout(() => {
        if (mockOscillator.onended) {
          mockOscillator.onended();
        }
      }, 0);
      
      await playPromise;

      expect(mockAudioContext.createOscillator).toHaveBeenCalled();
      expect(mockAudioContext.createGain).toHaveBeenCalled();
      expect(mockOscillator.connect).toHaveBeenCalledWith(mockGainNode);
      expect(mockGainNode.connect).toHaveBeenCalledWith(mockAudioContext.destination);
      expect(mockOscillator.frequency.setValueAtTime).toHaveBeenCalledWith(440, 0);
      expect(mockOscillator.start).toHaveBeenCalledWith(0);
      expect(mockOscillator.stop).toHaveBeenCalledWith(0.5);
    });

    it('should set correct waveform type', async () => {
      const squareSound: SoundItem = { ...testSound, waveform: 'square' };
      
      mockOscillator.onended = null;
      const playPromise = audioService.playSound(squareSound);
      
      setTimeout(() => {
        if (mockOscillator.onended) {
          mockOscillator.onended();
        }
      }, 0);
      
      await playPromise;

      expect(mockOscillator.type).toBe('square');
    });

    it('should throw error when audio context is not available', async () => {
      const unsupportedService = new AudioService();
      // Force unsupported state
      (unsupportedService as any).isInitialized = false;

      await expect(unsupportedService.playSound(testSound)).rejects.toThrow('Audio context not available');
    });

    it('should resume suspended audio context', async () => {
      mockAudioContext.state = 'suspended';
      
      mockOscillator.onended = null;
      const playPromise = audioService.playSound(testSound);
      
      setTimeout(() => {
        if (mockOscillator.onended) {
          mockOscillator.onended();
        }
      }, 0);
      
      await playPromise;

      expect(mockAudioContext.resume).toHaveBeenCalled();
    });
  });

  describe('playSequence', () => {
    it('should play multiple sounds in sequence', async () => {
      const sounds: SoundItem[] = [
        { id: '1', frequency: 440, duration: 200, waveform: 'sine' },
        { id: '2', frequency: 880, duration: 200, waveform: 'square' }
      ];

      // Mock the delay and sound playing
      vi.spyOn(audioService as any, 'delay').mockResolvedValue(undefined);
      vi.spyOn(audioService, 'playSound').mockResolvedValue(undefined);

      await audioService.playSequence(sounds, 100);

      expect(audioService.playSound).toHaveBeenCalledTimes(2);
      expect(audioService.playSound).toHaveBeenNthCalledWith(1, sounds[0]);
      expect(audioService.playSound).toHaveBeenNthCalledWith(2, sounds[1]);
      expect((audioService as any).delay).toHaveBeenCalledWith(100);
    });

    it('should throw error when audio context is not available', async () => {
      const unsupportedService = new AudioService();
      (unsupportedService as any).isInitialized = false;

      await expect(unsupportedService.playSequence([testSound])).rejects.toThrow('Audio context not available');
    });
  });

  describe('generateTone', () => {
    it('should generate a tone with correct properties', () => {
      const tone = audioService.generateTone(523.25, 600, 'triangle');

      expect(tone.frequency).toBe(523.25);
      expect(tone.duration).toBe(600);
      expect(tone.waveform).toBe('triangle');
      expect(tone.id).toMatch(/^tone_523\.25_\d+$/);
    });

    it('should use default values when not specified', () => {
      const tone = audioService.generateTone(440);

      expect(tone.frequency).toBe(440);
      expect(tone.duration).toBe(500);
      expect(tone.waveform).toBe('sine');
    });
  });

  describe('generateSoundSet', () => {
    it('should generate correct number of sounds', () => {
      const sounds = audioService.generateSoundSet(5);
      expect(sounds).toHaveLength(5);
    });

    it('should cycle through base frequencies', () => {
      const sounds = audioService.generateSoundSet(8);
      
      // First 7 should use different frequencies
      expect(sounds[0].frequency).toBe(261.63); // C4
      expect(sounds[1].frequency).toBe(329.63); // E4
      expect(sounds[6].frequency).toBe(1046.50); // C6
      
      // 8th should cycle back to first frequency
      expect(sounds[7].frequency).toBe(261.63); // C4 again
    });

    it('should cycle through waveforms', () => {
      const sounds = audioService.generateSoundSet(21); // 3 full cycles of 7 frequencies
      
      // First cycle should be sine
      expect(sounds[0].waveform).toBe('sine');
      expect(sounds[6].waveform).toBe('sine');
      
      // Second cycle should be square
      expect(sounds[7].waveform).toBe('square');
      expect(sounds[13].waveform).toBe('square');
      
      // Third cycle should be triangle
      expect(sounds[14].waveform).toBe('triangle');
      expect(sounds[20].waveform).toBe('triangle');
    });
  });

  describe('volume control', () => {
    it('should set and get volume correctly', () => {
      audioService.setVolume(0.7);
      expect(audioService.getVolume()).toBe(0.7);
    });

    it('should clamp volume to valid range', () => {
      audioService.setVolume(-0.5);
      expect(audioService.getVolume()).toBe(0);

      audioService.setVolume(1.5);
      expect(audioService.getVolume()).toBe(1);
    });
  });

  describe('dispose', () => {
    it('should close audio context and reset state', () => {
      audioService.dispose();

      expect(mockAudioContext.close).toHaveBeenCalled();
      expect(audioService.isSupported()).toBe(false);
    });
  });
});