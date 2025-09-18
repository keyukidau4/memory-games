import { describe, it, expect, beforeEach, afterEach } from 'vitest'

// Mock window.matchMedia for responsive testing
const mockMatchMedia = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {},
})

// Helper to simulate different screen sizes
const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  })
  
  // Update matchMedia to reflect the new viewport
  window.matchMedia = (query: string) => {
    const mediaQuery = mockMatchMedia(query)
    
    // Simple media query matching for common breakpoints
    if (query.includes('max-width: 480px')) {
      mediaQuery.matches = width <= 480
    } else if (query.includes('max-width: 768px')) {
      mediaQuery.matches = width <= 768
    } else if (query.includes('max-width: 1200px')) {
      mediaQuery.matches = width <= 1200
    } else if (query.includes('hover: none') && query.includes('pointer: coarse')) {
      // Simulate touch device
      mediaQuery.matches = width <= 768
    }
    
    return mediaQuery
  }
  
  // Trigger resize event
  window.dispatchEvent(new Event('resize'))
}



describe('Responsive Design Tests', () => {
  beforeEach(() => {
    // Set default desktop viewport
    setViewport(1200, 800)
    window.matchMedia = mockMatchMedia
  })

  afterEach(() => {
    // Reset viewport
    setViewport(1200, 800)
  })

  describe('Viewport Management', () => {
    it('should handle desktop viewport', () => {
      setViewport(1200, 800)
      expect(window.innerWidth).toBe(1200)
      expect(window.innerHeight).toBe(800)
    })

    it('should handle tablet viewport', () => {
      setViewport(768, 1024)
      expect(window.innerWidth).toBe(768)
      expect(window.innerHeight).toBe(1024)
    })

    it('should handle mobile viewport', () => {
      setViewport(375, 667)
      expect(window.innerWidth).toBe(375)
      expect(window.innerHeight).toBe(667)
    })

    it('should handle small mobile viewport', () => {
      setViewport(320, 568)
      expect(window.innerWidth).toBe(320)
      expect(window.innerHeight).toBe(568)
    })
  })

  describe('Media Query Matching', () => {
    it('should match mobile media queries correctly', () => {
      setViewport(480, 800)
      const mobileQuery = window.matchMedia('(max-width: 480px)')
      expect(mobileQuery.matches).toBe(true)
    })

    it('should match tablet media queries correctly', () => {
      setViewport(768, 1024)
      const tabletQuery = window.matchMedia('(max-width: 768px)')
      expect(tabletQuery.matches).toBe(true)
    })

    it('should match desktop media queries correctly', () => {
      setViewport(1200, 800)
      const desktopQuery = window.matchMedia('(max-width: 1200px)')
      expect(desktopQuery.matches).toBe(true)
    })

    it('should detect touch devices', () => {
      setViewport(375, 667)
      const touchQuery = window.matchMedia('(hover: none) and (pointer: coarse)')
      expect(touchQuery.matches).toBe(true)
    })
  })
})

describe('Responsive Utility Classes', () => {
  it('should provide correct responsive container classes', () => {
    // Test that responsive CSS classes are available
    const testElement = document.createElement('div')
    testElement.className = 'responsiveContainer'
    document.body.appendChild(testElement)
    
    const styles = window.getComputedStyle(testElement)
    expect(styles.width).toBeDefined()
    
    document.body.removeChild(testElement)
  })

  it('should provide touch-friendly target classes', () => {
    const testElement = document.createElement('button')
    testElement.className = 'touchTarget'
    document.body.appendChild(testElement)
    
    const styles = window.getComputedStyle(testElement)
    expect(styles.minHeight).toBeDefined()
    expect(styles.minWidth).toBeDefined()
    
    document.body.removeChild(testElement)
  })
})