import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SoundButton } from '../components/SoundButton';
import type { SoundItem } from '../types/games';
import * as AudioServiceModule from '../services/AudioService';

// Mock the AudioService
vi.mock('../services/AudioService', () => ({
  audioService: {
    playSound: vi.fn(),
    isSupported: vi.fn(() => true)
  }
}));

const mockAudioService = AudioServiceModule.audioService as any;

describe('SoundButton', () => {
  let testSound: SoundItem;
  let mockOnClick: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockOnClick = vi.fn();
    testSound = {
      id: 'test-sound',
      frequency: 440,
      duration: 500,
      waveform: 'sine'
    };
  });

  describe('rendering', () => {
    it('should render with correct frequency label', () => {
      render(<SoundButton sound={testSound} />);
      
      expect(screen.getByText('440Hz')).toBeInTheDocument();
    });

    it('should render with musical note label for known frequencies', () => {
      const c4Sound: SoundItem = { ...testSound, frequency: 261.63 };
      render(<SoundButton sound={c4Sound} />);
      
      expect(screen.getByText('C4')).toBeInTheDocument();
    });

    it('should render correct waveform icon', () => {
      const { rerender } = render(<SoundButton sound={testSound} />);
      expect(screen.getByText('∿')).toBeInTheDocument(); // sine wave

      const squareSound: SoundItem = { ...testSound, waveform: 'square' };
      rerender(<SoundButton sound={squareSound} />);
      expect(screen.getByText('⊓')).toBeInTheDocument(); // square wave

      const triangleSound: SoundItem = { ...testSound, waveform: 'triangle' };
      rerender(<SoundButton sound={triangleSound} />);
      expect(screen.getByText('△')).toBeInTheDocument(); // triangle wave
    });

    it('should render children when provided', () => {
      render(
        <SoundButton sound={testSound}>
          <span>Custom Content</span>
        </SoundButton>
      );
      
      expect(screen.getByText('Custom Content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(<SoundButton sound={testSound} className="custom-class" />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-class');
    });
  });

  describe('accessibility', () => {
    it('should have proper aria-label', () => {
      render(<SoundButton sound={testSound} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Play 440Hz sine tone');
    });

    it('should have proper aria-label for known frequencies', () => {
      const c4Sound: SoundItem = { ...testSound, frequency: 261.63 };
      render(<SoundButton sound={c4Sound} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Play C4 sine tone');
    });

    it('should be keyboard accessible', () => {
      render(<SoundButton sound={testSound} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      button.focus();
      fireEvent.keyDown(button, { key: 'Enter' });
      
      expect(button).toHaveFocus();
    });
  });

  describe('interaction', () => {
    it('should play sound and call onClick when clicked', async () => {
      mockAudioService.playSound.mockResolvedValue(undefined);
      
      render(<SoundButton sound={testSound} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(mockAudioService.playSound).toHaveBeenCalledWith(testSound);
        expect(mockOnClick).toHaveBeenCalledWith(testSound);
      });
    });

    it('should not play sound when disabled', async () => {
      render(<SoundButton sound={testSound} isDisabled={true} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(mockAudioService.playSound).not.toHaveBeenCalled();
      expect(mockOnClick).not.toHaveBeenCalled();
      expect(button).toBeDisabled();
    });

    it('should not play sound when already playing', async () => {
      render(<SoundButton sound={testSound} isPlaying={true} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(mockAudioService.playSound).not.toHaveBeenCalled();
      expect(mockOnClick).not.toHaveBeenCalled();
    });

    it('should handle audio service errors gracefully', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockAudioService.playSound.mockRejectedValue(new Error('Audio failed'));
      
      render(<SoundButton sound={testSound} onClick={mockOnClick} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalledWith('Failed to play sound:', expect.any(Error));
      });

      consoleError.mockRestore();
    });

    it('should show playing state during sound playback', async () => {
      let resolvePlaySound: () => void;
      const playPromise = new Promise<void>((resolve) => {
        resolvePlaySound = resolve;
      });
      mockAudioService.playSound.mockReturnValue(playPromise);
      
      render(<SoundButton sound={testSound} />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);

      // Should show playing state
      await waitFor(() => {
        expect(button.className).toContain('playing');
        expect(screen.getByText('∿')).toBeInTheDocument(); // waveform icon still visible
      });

      // Resolve the promise to end playing state
      resolvePlaySound!();
      
      await waitFor(() => {
        expect(button.className).not.toContain('playing');
      });
    });
  });

  describe('visual states', () => {
    it('should apply playing class when isPlaying prop is true', () => {
      render(<SoundButton sound={testSound} isPlaying={true} />);
      
      const button = screen.getByRole('button');
      expect(button.className).toContain('playing');
    });

    it('should apply disabled class when isDisabled prop is true', () => {
      render(<SoundButton sound={testSound} isDisabled={true} />);
      
      const button = screen.getByRole('button');
      expect(button.className).toContain('disabled');
      expect(button).toBeDisabled();
    });

    it('should show playing indicator when playing', () => {
      render(<SoundButton sound={testSound} isPlaying={true} />);
      
      expect(document.querySelector('[class*="playingIndicator"]')).toBeInTheDocument();
      expect(document.querySelector('[class*="soundWave"]')).toBeInTheDocument();
    });
  });

  describe('frequency mapping', () => {
    const frequencyTests = [
      { frequency: 261.63, expected: 'C4' },
      { frequency: 329.63, expected: 'E4' },
      { frequency: 392.00, expected: 'G4' },
      { frequency: 523.25, expected: 'C5' },
      { frequency: 659.25, expected: 'E5' },
      { frequency: 783.99, expected: 'G5' },
      { frequency: 1046.50, expected: 'C6' },
      { frequency: 999.99, expected: '1000Hz' } // Unknown frequency
    ];

    frequencyTests.forEach(({ frequency, expected }) => {
      it(`should display ${expected} for frequency ${frequency}`, () => {
        const sound: SoundItem = { ...testSound, frequency };
        render(<SoundButton sound={sound} />);
        
        expect(screen.getByText(expected)).toBeInTheDocument();
      });
    });
  });
});