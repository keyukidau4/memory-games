import React, { createContext, useContext, useReducer, useEffect } from 'react'

interface AccessibilityState {
  highContrastMode: boolean
  reducedMotion: boolean
  keyboardNavigation: boolean
  screenReaderMode: boolean
  fontSize: 'small' | 'medium' | 'large'
  colorBlindMode: boolean
}

type AccessibilityAction =
  | { type: 'TOGGLE_HIGH_CONTRAST' }
  | { type: 'TOGGLE_REDUCED_MOTION' }
  | { type: 'TOGGLE_KEYBOARD_NAVIGATION' }
  | { type: 'TOGGLE_SCREEN_READER_MODE' }
  | { type: 'SET_FONT_SIZE'; payload: 'small' | 'medium' | 'large' }
  | { type: 'TOGGLE_COLOR_BLIND_MODE' }
  | { type: 'RESET_PREFERENCES' }

interface AccessibilityContextType {
  state: AccessibilityState
  dispatch: React.Dispatch<AccessibilityAction>
  announceToScreenReader: (message: string, priority?: 'polite' | 'assertive') => void
}

const initialState: AccessibilityState = {
  highContrastMode: false,
  reducedMotion: false,
  keyboardNavigation: false,
  screenReaderMode: false,
  fontSize: 'medium',
  colorBlindMode: false
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined)

const accessibilityReducer = (state: AccessibilityState, action: AccessibilityAction): AccessibilityState => {
  switch (action.type) {
    case 'TOGGLE_HIGH_CONTRAST':
      return { ...state, highContrastMode: !state.highContrastMode }
    case 'TOGGLE_REDUCED_MOTION':
      return { ...state, reducedMotion: !state.reducedMotion }
    case 'TOGGLE_KEYBOARD_NAVIGATION':
      return { ...state, keyboardNavigation: !state.keyboardNavigation }
    case 'TOGGLE_SCREEN_READER_MODE':
      return { ...state, screenReaderMode: !state.screenReaderMode }
    case 'SET_FONT_SIZE':
      return { ...state, fontSize: action.payload }
    case 'TOGGLE_COLOR_BLIND_MODE':
      return { ...state, colorBlindMode: !state.colorBlindMode }
    case 'RESET_PREFERENCES':
      return initialState
    default:
      return state
  }
}

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(accessibilityReducer, initialState)

  // Create live region for screen reader announcements
  const announceToScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const liveRegion = document.getElementById('accessibility-live-region')
    if (liveRegion) {
      liveRegion.setAttribute('aria-live', priority)
      liveRegion.textContent = ''
      setTimeout(() => {
        liveRegion.textContent = message
      }, 100)
    }
  }

  // Apply accessibility preferences to document
  useEffect(() => {
    const root = document.documentElement

    // High contrast mode
    if (state.highContrastMode) {
      root.setAttribute('data-high-contrast', 'true')
    } else {
      root.removeAttribute('data-high-contrast')
    }

    // Reduced motion
    if (state.reducedMotion) {
      root.setAttribute('data-reduced-motion', 'true')
    } else {
      root.removeAttribute('data-reduced-motion')
    }

    // Font size
    root.setAttribute('data-font-size', state.fontSize)

    // Color blind mode
    if (state.colorBlindMode) {
      root.setAttribute('data-color-blind', 'true')
    } else {
      root.removeAttribute('data-color-blind')
    }

    // Keyboard navigation
    if (state.keyboardNavigation) {
      root.classList.add('keyboard-navigation')
    } else {
      root.classList.remove('keyboard-navigation')
    }
  }, [state])

  // Detect user preferences on mount
  useEffect(() => {
    // Check for high contrast preference
    const highContrastQuery = window.matchMedia('(prefers-contrast: high)')
    if (highContrastQuery.matches) {
      dispatch({ type: 'TOGGLE_HIGH_CONTRAST' })
    }

    // Check for reduced motion preference
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) {
      dispatch({ type: 'TOGGLE_REDUCED_MOTION' })
    }

    // Listen for changes
    const handleHighContrastChange = (e: MediaQueryListEvent) => {
      if (e.matches !== state.highContrastMode) {
        dispatch({ type: 'TOGGLE_HIGH_CONTRAST' })
      }
    }

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches !== state.reducedMotion) {
        dispatch({ type: 'TOGGLE_REDUCED_MOTION' })
      }
    }

    highContrastQuery.addEventListener('change', handleHighContrastChange)
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange)

    return () => {
      highContrastQuery.removeEventListener('change', handleHighContrastChange)
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange)
    }
  }, [state.highContrastMode, state.reducedMotion])

  // Keyboard navigation detection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && !state.keyboardNavigation) {
        dispatch({ type: 'TOGGLE_KEYBOARD_NAVIGATION' })
      }
    }

    const handleMouseDown = () => {
      if (state.keyboardNavigation) {
        dispatch({ type: 'TOGGLE_KEYBOARD_NAVIGATION' })
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleMouseDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [state.keyboardNavigation])

  // Create live region on mount
  useEffect(() => {
    const liveRegion = document.createElement('div')
    liveRegion.id = 'accessibility-live-region'
    liveRegion.setAttribute('aria-live', 'polite')
    liveRegion.setAttribute('aria-atomic', 'true')
    liveRegion.style.position = 'absolute'
    liveRegion.style.left = '-10000px'
    liveRegion.style.width = '1px'
    liveRegion.style.height = '1px'
    liveRegion.style.overflow = 'hidden'
    
    document.body.appendChild(liveRegion)

    return () => {
      const existingRegion = document.getElementById('accessibility-live-region')
      if (existingRegion) {
        document.body.removeChild(existingRegion)
      }
    }
  }, [])

  return (
    <AccessibilityContext.Provider value={{ state, dispatch, announceToScreenReader }}>
      {children}
    </AccessibilityContext.Provider>
  )
}

export const useAccessibilityContext = () => {
  const context = useContext(AccessibilityContext)
  if (!context) {
    throw new Error('useAccessibilityContext must be used within an AccessibilityProvider')
  }
  return context
}

export default AccessibilityContext