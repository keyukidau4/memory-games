import { useEffect, useRef, useCallback, useState } from 'react'

interface UseAccessibilityOptions {
  announceChanges?: boolean
  trapFocus?: boolean
  enableKeyboardNavigation?: boolean
  highContrastMode?: boolean
}

interface UseAccessibilityReturn {
  announceToScreenReader: (message: string, priority?: 'polite' | 'assertive') => void
  setFocusTrap: (enabled: boolean) => void
  isHighContrastMode: boolean
  toggleHighContrastMode: () => void
  keyboardNavigationEnabled: boolean
  focusElement: (element: HTMLElement | null) => void
  getAriaLabel: (baseLabel: string, context?: string) => string
}

export const useAccessibility = (options: UseAccessibilityOptions = {}): UseAccessibilityReturn => {
  const {
    announceChanges = true,
    trapFocus = false,
    enableKeyboardNavigation = true,
    highContrastMode = false
  } = options

  const [isHighContrastMode, setIsHighContrastMode] = useState(highContrastMode)
  const [keyboardNavigationEnabled, setKeyboardNavigationEnabled] = useState(enableKeyboardNavigation)
  const liveRegionRef = useRef<HTMLDivElement | null>(null)
  const focusTrapRef = useRef<HTMLElement | null>(null)
  const lastFocusedElement = useRef<HTMLElement | null>(null)

  // Create live region for screen reader announcements
  useEffect(() => {
    if (!announceChanges) return

    const liveRegion = document.createElement('div')
    liveRegion.setAttribute('aria-live', 'polite')
    liveRegion.setAttribute('aria-atomic', 'true')
    liveRegion.className = 'liveRegionPolite'
    liveRegion.style.position = 'absolute'
    liveRegion.style.left = '-10000px'
    liveRegion.style.width = '1px'
    liveRegion.style.height = '1px'
    liveRegion.style.overflow = 'hidden'
    
    document.body.appendChild(liveRegion)
    liveRegionRef.current = liveRegion

    return () => {
      if (liveRegionRef.current) {
        document.body.removeChild(liveRegionRef.current)
      }
    }
  }, [announceChanges])

  // Announce messages to screen readers
  const announceToScreenReader = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (!liveRegionRef.current) return

    // Update aria-live attribute based on priority
    liveRegionRef.current.setAttribute('aria-live', priority)
    
    // Clear and set the message
    liveRegionRef.current.textContent = ''
    setTimeout(() => {
      if (liveRegionRef.current) {
        liveRegionRef.current.textContent = message
      }
    }, 100)
  }, [])

  // Focus trap management
  const setFocusTrap = useCallback((enabled: boolean) => {
    if (!trapFocus) return

    if (enabled) {
      lastFocusedElement.current = document.activeElement as HTMLElement
      
      const focusableElements = focusTrapRef.current?.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      
      if (focusableElements && focusableElements.length > 0) {
        const firstElement = focusableElements[0] as HTMLElement
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement
        
        const handleTabKey = (e: KeyboardEvent) => {
          if (e.key !== 'Tab') return
          
          if (e.shiftKey) {
            if (document.activeElement === firstElement) {
              e.preventDefault()
              lastElement.focus()
            }
          } else {
            if (document.activeElement === lastElement) {
              e.preventDefault()
              firstElement.focus()
            }
          }
        }
        
        document.addEventListener('keydown', handleTabKey)
        firstElement.focus()
        
        return () => {
          document.removeEventListener('keydown', handleTabKey)
        }
      }
    } else {
      if (lastFocusedElement.current) {
        lastFocusedElement.current.focus()
        lastFocusedElement.current = null
      }
    }
  }, [trapFocus])

  // High contrast mode toggle
  const toggleHighContrastMode = useCallback(() => {
    const newMode = !isHighContrastMode
    setIsHighContrastMode(newMode)
    
    if (newMode) {
      document.documentElement.setAttribute('data-high-contrast', 'true')
      announceToScreenReader('High contrast mode enabled')
    } else {
      document.documentElement.removeAttribute('data-high-contrast')
      announceToScreenReader('High contrast mode disabled')
    }
  }, [isHighContrastMode, announceToScreenReader])

  // Focus management
  const focusElement = useCallback((element: HTMLElement | null) => {
    if (!element) return
    
    // Ensure element is focusable
    if (!element.hasAttribute('tabindex') && ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'].indexOf(element.tagName) === -1) {
      element.setAttribute('tabindex', '-1')
    }
    
    element.focus()
  }, [])

  // Generate accessible labels
  const getAriaLabel = useCallback((baseLabel: string, context?: string) => {
    if (context) {
      return `${baseLabel}, ${context}`
    }
    return baseLabel
  }, [])

  // Keyboard navigation setup
  useEffect(() => {
    if (!enableKeyboardNavigation) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Enable keyboard navigation detection
      if (e.key === 'Tab') {
        setKeyboardNavigationEnabled(true)
        document.body.classList.add('keyboard-navigation')
      }
    }

    const handleMouseDown = () => {
      document.body.classList.remove('keyboard-navigation')
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleMouseDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [enableKeyboardNavigation])

  // Detect user preferences
  useEffect(() => {
    // Check for high contrast preference
    const highContrastQuery = window.matchMedia('(prefers-contrast: high)')
    if (highContrastQuery.matches) {
      setIsHighContrastMode(true)
      document.documentElement.setAttribute('data-high-contrast', 'true')
    }

    // Check for reduced motion preference
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) {
      document.documentElement.setAttribute('data-reduced-motion', 'true')
    }

    // Listen for changes
    const handleHighContrastChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsHighContrastMode(true)
        document.documentElement.setAttribute('data-high-contrast', 'true')
      }
    }

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        document.documentElement.setAttribute('data-reduced-motion', 'true')
      } else {
        document.documentElement.removeAttribute('data-reduced-motion')
      }
    }

    highContrastQuery.addEventListener('change', handleHighContrastChange)
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange)

    return () => {
      highContrastQuery.removeEventListener('change', handleHighContrastChange)
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange)
    }
  }, [])

  return {
    announceToScreenReader,
    setFocusTrap,
    isHighContrastMode,
    toggleHighContrastMode,
    keyboardNavigationEnabled,
    focusElement,
    getAriaLabel
  }
}

// Hook for managing game-specific accessibility
export const useGameAccessibility = (gameType: string) => {
  const accessibility = useAccessibility({
    announceChanges: true,
    enableKeyboardNavigation: true
  })

  const announceGameState = useCallback((state: string, score?: number, level?: number) => {
    let message = `Game ${state}`
    if (score !== undefined) message += `, Score: ${score}`
    if (level !== undefined) message += `, Level: ${level}`
    
    accessibility.announceToScreenReader(message, 'polite')
  }, [accessibility])

  const announceGameAction = useCallback((action: string, result?: 'correct' | 'incorrect') => {
    let message = action
    if (result) {
      message += result === 'correct' ? ', Correct!' : ', Incorrect'
    }
    
    accessibility.announceToScreenReader(message, 'assertive')
  }, [accessibility])

  const getGameElementLabel = useCallback((elementType: string, position?: number, state?: string) => {
    let label = `${gameType} ${elementType}`
    if (position !== undefined) label += ` ${position + 1}`
    if (state) label += `, ${state}`
    
    return label
  }, [gameType])

  return {
    ...accessibility,
    announceGameState,
    announceGameAction,
    getGameElementLabel
  }
}

export default useAccessibility