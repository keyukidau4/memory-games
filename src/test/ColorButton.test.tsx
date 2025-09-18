import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ColorButton } from '../components/ColorButton';
import { Color } from '../types/games';

// Mock color for testing
const mockColor: Color = {
  id: 'test-red',
  name: 'Red',
  hex: '#ef4444',
  rgb: { r: 239, g: 68, b: 68 }
};

describe('ColorButton', () => {
  it('renders with color name', () => {
    render(<ColorButton color={mockColor} />);
    expect(screen.getByText('Red')).toBeInTheDocument();
  });

  it('applies correct background color', () => {
    render(<ColorButton color={mockColor} />);
    const button = screen.getByRole('button');
    expect(button).toHaveStyle({ backgroundColor: '#ef4444' });
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<ColorButton color={mockColor} onClick={handleClick} />);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledWith(mockColor);
  });

  it('does not call onClick when disabled', () => {
    const handleClick = vi.fn();
    render(<ColorButton color={mockColor} onClick={handleClick} isDisabled />);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('does not call onClick when inactive', () => {
    const handleClick = vi.fn();
    render(<ColorButton color={mockColor} onClick={handleClick} isActive={false} />);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('handles keyboard navigation', () => {
    const handleClick = vi.fn();
    render(<ColorButton color={mockColor} onClick={handleClick} />);
    
    const button = screen.getByRole('button');
    
    // Test Enter key
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(handleClick).toHaveBeenCalledWith(mockColor);
    
    // Test Space key
    fireEvent.keyDown(button, { key: ' ' });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  it('does not handle keyboard events when disabled', () => {
    const handleClick = vi.fn();
    render(<ColorButton color={mockColor} onClick={handleClick} isDisabled />);
    
    const button = screen.getByRole('button');
    fireEvent.keyDown(button, { key: 'Enter' });
    
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('applies highlighted class when highlighted', () => {
    render(<ColorButton color={mockColor} isHighlighted />);
    const button = screen.getByRole('button');
    expect(button.className).toContain('buttonHighlighted');
  });

  it('applies inactive class when not active', () => {
    render(<ColorButton color={mockColor} isActive={false} />);
    const button = screen.getByRole('button');
    expect(button.className).toContain('buttonInactive');
  });

  it('applies disabled class when disabled', () => {
    render(<ColorButton color={mockColor} isDisabled />);
    const button = screen.getByRole('button');
    expect(button.className).toContain('buttonDisabled');
  });

  it('applies correct size classes', () => {
    const { rerender } = render(<ColorButton color={mockColor} size="small" />);
    expect(screen.getByRole('button').className).toContain('buttonSmall');
    
    rerender(<ColorButton color={mockColor} size="medium" />);
    expect(screen.getByRole('button').className).toContain('buttonMedium');
    
    rerender(<ColorButton color={mockColor} size="large" />);
    expect(screen.getByRole('button').className).toContain('buttonLarge');
  });

  it('sets correct aria attributes', () => {
    render(<ColorButton color={mockColor} isHighlighted />);
    const button = screen.getByRole('button');
    
    expect(button).toHaveAttribute('aria-label', 'Red color button');
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('sets aria-pressed to false when not highlighted', () => {
    render(<ColorButton color={mockColor} isHighlighted={false} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('applies custom className', () => {
    render(<ColorButton color={mockColor} className="custom-class" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-class');
  });

  it('renders custom children', () => {
    render(
      <ColorButton color={mockColor}>
        <span>Custom Content</span>
      </ColorButton>
    );
    expect(screen.getByText('Custom Content')).toBeInTheDocument();
  });

  it('sets custom highlight duration', () => {
    render(<ColorButton color={mockColor} highlightDuration={1000} />);
    const button = screen.getByRole('button');
    expect(button).toHaveStyle({ '--highlight-duration': '1000ms' });
  });

  it('calculates correct text color for accessibility', () => {
    // Test with light color (should use dark text)
    const lightColor: Color = {
      id: 'light-yellow',
      name: 'Light Yellow',
      hex: '#ffff00',
      rgb: { r: 255, g: 255, b: 0 }
    };
    
    render(<ColorButton color={lightColor} />);
    const button = screen.getByRole('button');
    expect(button).toHaveStyle({ color: '#000000' });
  });

  it('shows highlight overlay when highlighted', () => {
    const { container } = render(<ColorButton color={mockColor} isHighlighted />);
    const overlay = container.querySelector('[class*="highlightOverlay"]');
    expect(overlay).toBeInTheDocument();
  });

  it('does not show highlight overlay when not highlighted', () => {
    const { container } = render(<ColorButton color={mockColor} isHighlighted={false} />);
    const overlay = container.querySelector('[class*="highlightOverlay"]');
    expect(overlay).not.toBeInTheDocument();
  });
});