import React, { useState, useCallback } from 'react';
import type { SoundItem } from '../types/games';
import { audioService } from '../services/AudioService';
import styles from '../styles/sound-button.module.css';

interface SoundButtonProps {
  sound: SoundItem;
  isPlaying?: boolean;
  isDisabled?: boolean;
  onClick?: (sound: SoundItem) => void;
  className?: string;
  children?: React.ReactNode;
}

export const SoundButton: React.FC<SoundButtonProps> = ({
  sound,
  isPlaying = false,
  isDisabled = false,
  onClick,
  className = '',
  children
}) => {
  const [isLocalPlaying, setIsLocalPlaying] = useState(false);

  const handleClick = useCallback(async () => {
    if (isDisabled || isPlaying || isLocalPlaying) return;

    try {
      setIsLocalPlaying(true);
      await audioService.playSound(sound);
      onClick?.(sound);
    } catch (error) {
      console.error('Failed to play sound:', error);
    } finally {
      setIsLocalPlaying(false);
    }
  }, [sound, isDisabled, isPlaying, isLocalPlaying, onClick]);

  const buttonClasses = [
    styles.soundButton,
    isPlaying || isLocalPlaying ? styles.playing : '',
    isDisabled ? styles.disabled : '',
    className
  ].filter(Boolean).join(' ');

  const getFrequencyLabel = (frequency: number): string => {
    const noteMap: Record<number, string> = {
      261.63: 'C4',
      329.63: 'E4',
      392.00: 'G4',
      523.25: 'C5',
      659.25: 'E5',
      783.99: 'G5',
      1046.50: 'C6'
    };
    return noteMap[frequency] || `${Math.round(frequency)}Hz`;
  };

  const getWaveformIcon = (waveform: string): string => {
    switch (waveform) {
      case 'sine': return '∿';
      case 'square': return '⊓';
      case 'triangle': return '△';
      default: return '♪';
    }
  };

  return (
    <button
      className={buttonClasses}
      onClick={handleClick}
      disabled={isDisabled}
      aria-label={`Play ${getFrequencyLabel(sound.frequency)} ${sound.waveform} tone`}
      type="button"
    >
      <div className={styles.soundInfo}>
        <span className={styles.waveformIcon}>
          {getWaveformIcon(sound.waveform)}
        </span>
        <span className={styles.frequencyLabel}>
          {getFrequencyLabel(sound.frequency)}
        </span>
      </div>
      {children}
      {(isPlaying || isLocalPlaying) && (
        <div className={styles.playingIndicator}>
          <div className={styles.soundWave}></div>
        </div>
      )}
    </button>
  );
};