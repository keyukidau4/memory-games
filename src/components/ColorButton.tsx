import React, { useCallback } from 'react';
import type { Color } from '../types/games';
import styles from '../styles/color-button.module.css';

interface ColorButtonProps {
  color: Color;
  isHighlighted?: boolean;
  isActive?: boolean;
  isDisabled?: boolean;
  onClick?: (color: Color) => void;
  size?: 'small' | 'medium' | 'large';
  highlightDuration?: number;
  className?: string;
  children?: React.ReactNode;
}

export const ColorButton: React.FC<ColorButtonProps> = ({
  color,
  isHighlighted = false,
  isActive = true,
  isDisabled = false,
  onClick,
  size = 'medium',
  highlightDuration = 600,
  className = '',
  children
}) => {
  const handleClick = useCallback(() => {
    if (isDisabled || !isActive) return;
    onClick?.(color);
  }, [color, isDisabled, isActive, onClick]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !isDisabled && isActive) {
      e.preventDefault();
      handleClick();
    }
  }, [handleClick, isDisabled, isActive]);

  const buttonClasses = [
    styles.colorButton,
    styles[`button${size.charAt(0).toUpperCase() + size.slice(1)}`],
    isHighlighted ? styles.buttonHighlighted : '',
    !isActive ? styles.buttonInactive : '',
    isDisabled ? styles.buttonDisabled : '',
    className
  ].filter(Boolean).join(' ');

  // Calculate contrast ratio for accessibility
  const getLuminance = (r: number, g: number, b: number): number => {
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  };

  const getContrastRatio = (color1: { r: number; g: number; b: number }, color2: { r: number; g: number; b: number }): number => {
    const lum1 = getLuminance(color1.r, color1.g, color1.b);
    const lum2 = getLuminance(color2.r, color2.g, color2.b);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  };

  // Determine text color based on background color for accessibility
  const whiteColor = { r: 255, g: 255, b: 255 };
  const blackColor = { r: 0, g: 0, b: 0 };
  const whiteContrast = getContrastRatio(color.rgb, whiteColor);
  const blackContrast = getContrastRatio(color.rgb, blackColor);
  const textColor = whiteContrast > blackContrast ? '#ffffff' : '#000000';

  const buttonStyle: React.CSSProperties & { [key: `--${string}`]: string } = {
    backgroundColor: color.hex,
    color: textColor,
    '--highlight-duration': `${highlightDuration}ms`,
    '--color-rgb': `${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b}`,
    '--text-color': textColor
  };

  return (
    <button
      className={buttonClasses}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={isDisabled}
      style={buttonStyle}
      aria-label={`${color.name} color button`}
      aria-pressed={isHighlighted}
      type="button"
    >
      <div className={styles.buttonInner}>
        <div className={styles.buttonContent}>
          {children || (
            <div className={styles.colorInfo}>
              <span className={styles.colorName}>{color.name}</span>
            </div>
          )}
        </div>
        {isHighlighted && (
          <div className={styles.highlightOverlay}>
            <div className={styles.highlightRipple}></div>
          </div>
        )}
      </div>
    </button>
  );
};

export default ColorButton;