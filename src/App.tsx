import React, { useState, useEffect } from 'react'
import type { GameType } from './types'
import { NavigationProvider } from './contexts/NavigationContext'
import { AccessibilityProvider } from './contexts/AccessibilityContext'
import { MainMenu, StatisticsView } from './components'
import { LazyGameLoader } from './components/LazyGameLoader'
import { ToastContainer, useToast } from './components/ui/Toast'
import { PerformanceToggle } from './components/PerformanceDashboard'
import { usePerformanceMonitor, performanceBenchmarks } from './utils/performance'
import { StorageService } from './services/StorageService'
import type { GameResult } from './types'
import './components/LazyGameLoader.css'
import './App.css'

// Navigation types
type AppView = 'menu' | 'game' | 'statistics'

interface AppState {
  currentView: AppView
  currentGame: GameType | null
  isLoading: boolean
  error: string | null
}

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean
  errorType: 'game' | 'storage' | 'audio' | 'unknown'
  errorMessage: string
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: (error: Error) => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onError: (error: Error) => void }) {
    super(props)
    this.state = { hasError: false, errorType: 'unknown', errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const errorType = error.name.includes('Audio') ? 'audio' :
                     error.name.includes('Storage') ? 'storage' :
                     error.name.includes('Game') ? 'game' : 'unknown'
    
    return {
      hasError: true,
      errorType,
      errorMessage: error.message
    }
  }

  componentDidCatch(error: Error) {
    this.props.onError(error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h2>Something went wrong</h2>
          <p>Error type: {this.state.errorType}</p>
          <p>{this.state.errorMessage}</p>
          <button onClick={() => this.setState({ hasError: false, errorType: 'unknown', errorMessage: '' })}>
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

function App() {
  const [appState, setAppState] = useState<AppState>({
    currentView: 'menu',
    currentGame: null,
    isLoading: true,
    error: null
  })

  const { toasts, dismissToast, showSuccess, showError, showWarning, showInfo } = useToast()
  const { startTiming, endTiming, trackGameLoad, trackGameLoadComplete } = usePerformanceMonitor()
  const [storageService] = useState(() => new StorageService())

  // Initialize app
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Simulate initialization delay
        await new Promise(resolve => setTimeout(resolve, 500))
        
        setAppState(prev => ({
          ...prev,
          isLoading: false
        }))
      } catch (error) {
        setAppState(prev => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to initialize app'
        }))
      }
    }

    // Global error handlers
    const handleUnhandledError = (event: ErrorEvent) => {
      handleError(new Error(event.message || 'Unhandled error occurred'))
    }

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      handleError(new Error(event.reason?.message || 'Unhandled promise rejection'))
    }

    window.addEventListener('error', handleUnhandledError)
    window.addEventListener('unhandledrejection', handleUnhandledRejection)

    initializeApp()

    return () => {
      window.removeEventListener('error', handleUnhandledError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [])

  // Navigation handlers
  const navigateToMenu = () => {
    setAppState(prev => ({
      ...prev,
      currentView: 'menu',
      currentGame: null,
      error: null
    }))
  }

  const navigateToGame = (gameType: GameType) => {
    // Start performance tracking
    startTiming('navigation-to-game')
    trackGameLoad(gameType)
    
    setAppState(prev => ({
      ...prev,
      currentView: 'game',
      currentGame: gameType,
      error: null
    }))
    
    // Show info about game launch
    showInfo(
      'Game Starting',
      `Loading ${getGameTitle(gameType)}...`,
      { duration: 2000 }
    )
    
    // End navigation timing
    const navigationTime = endTiming('navigation-to-game')
    if (navigationTime && navigationTime > performanceBenchmarks.navigationTime) {
      console.warn(`Slow navigation detected: ${navigationTime.toFixed(2)}ms`)
    }
  }

  const navigateToStatistics = () => {
    setAppState(prev => ({
      ...prev,
      currentView: 'statistics',
      currentGame: null,
      error: null
    }))
  }

  const handleError = (error: Error) => {
    console.error('App Error:', error)
    
    // Enhanced error handling with different strategies based on error type
    let errorMessage = error.message
    let shouldReload = false
    let errorTitle = 'Error'
    
    if (error.name === 'ChunkLoadError' || error.message.includes('Loading chunk')) {
      errorTitle = 'Loading Error'
      errorMessage = 'Failed to load application resources. The page will refresh automatically.'
      shouldReload = true
    } else if (error.name === 'StorageError') {
      errorTitle = 'Storage Error'
      errorMessage = 'Unable to save your progress. Please check your browser settings.'
    } else if (error.name === 'AudioError') {
      errorTitle = 'Audio Unavailable'
      errorMessage = 'Audio features are not available. You can still play visual games.'
    } else if (error.name === 'GameError') {
      errorTitle = 'Game Error'
      errorMessage = error.message
    }
    
    // Show error toast
    if (error.name === 'AudioError') {
      showWarning(errorTitle, errorMessage)
    } else {
      showError(errorTitle, errorMessage, {
        action: shouldReload ? undefined : {
          label: 'Retry',
          onClick: () => setAppState(prev => ({ ...prev, error: null }))
        }
      })
    }
    
    // Set app error state for critical errors
    if (shouldReload || error.name === 'ChunkLoadError') {
      setAppState(prev => ({
        ...prev,
        error: errorMessage
      }))
    }
    
    // Auto-reload for critical errors
    if (shouldReload) {
      setTimeout(() => {
        window.location.reload()
      }, 3000)
    }
  }

  // Helper function to get game title from game type
  const getGameTitle = (gameType: GameType): string => {
    const titleMap: Record<GameType, string> = {
      'memory-match': 'Memory Match',
      'sequence-memory': 'Sequence Memory',
      'number-recall': 'Number Recall',
      'word-memory': 'Word Memory',
      'pattern-tap': 'Pattern Tap',
      'sound-memory': 'Sound Memory',
      'color-sequence': 'Color Sequence'
    }
    return titleMap[gameType] || 'Unknown Game'
  }

  // Helper function to handle game completion
  const handleGameComplete = (result: any) => {
    console.log('Game completed:', result)
    
    // Track game completion performance
    if (appState.currentGame) {
      const loadTime = trackGameLoadComplete(appState.currentGame)
      if (loadTime && loadTime > performanceBenchmarks.gameLoadTime) {
        console.warn(`Slow game load detected: ${loadTime.toFixed(2)}ms`)
      }
    }

    try {
      // Ensure we have the current game type
      if (!appState.currentGame) {
        console.error('No current game when handling completion')
        return
      }

      // Create a properly formatted GameResult
      const gameResult: GameResult = {
        gameType: appState.currentGame,
        score: result.score || 0,
        level: result.level || 1,
        duration: result.duration || 0,
        accuracy: result.accuracy || 0,
        timestamp: Date.now(),
        mistakes: result.mistakes || 0
      }

      // Save the result to storage
      storageService.saveGameResult(gameResult)
      console.log('Game result saved:', gameResult)

      // Show success notification
      showSuccess(
        'Game Complete!',
        `Great job! You scored ${gameResult.score} points.`,
        {
          duration: 4000,
          action: {
            label: 'View Stats',
            onClick: navigateToStatistics
          }
        }
      )
    } catch (error) {
      console.error('Failed to save game result:', error)
      
      // Still show success but with a warning about saving
      showSuccess(
        'Game Complete!',
        `Great job! You scored ${result.score || 0} points.`,
        { duration: 4000 }
      )
      
      showWarning(
        'Save Warning',
        'Your game result could not be saved to statistics.',
        { duration: 3000 }
      )
    }
  }

  // Helper function to render the appropriate game component with lazy loading
  const renderGameComponent = (gameType: GameType) => {
    return (
      <LazyGameLoader
        gameType={gameType}
        onGameComplete={handleGameComplete}
        onGameExit={navigateToMenu}
      />
    )
  }

  // Loading state
  if (appState.isLoading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading Memory Games...</p>
      </div>
    )
  }

  // Error state
  if (appState.error) {
    return (
      <div className="app-error">
        <h2>Application Error</h2>
        <p>{appState.error}</p>
        <button onClick={() => setAppState(prev => ({ ...prev, error: null }))}>
          Retry
        </button>
      </div>
    )
  }

  const navigationValue = {
    navigateToMenu,
    navigateToGame,
    navigateToStatistics
  }

  return (
    <ErrorBoundary onError={handleError}>
      <AccessibilityProvider>
        <NavigationProvider value={navigationValue}>
          <div className="app">
            <header className="app-header">
              <h1>Memory Games</h1>
              <nav className="app-nav" role="navigation" aria-label="Main navigation">
                <button 
                  onClick={navigateToMenu}
                  className={appState.currentView === 'menu' ? 'active' : ''}
                  aria-current={appState.currentView === 'menu' ? 'page' : undefined}
                >
                  Games
                </button>
                <button 
                  onClick={navigateToStatistics}
                  className={appState.currentView === 'statistics' ? 'active' : ''}
                  aria-current={appState.currentView === 'statistics' ? 'page' : undefined}
                >
                  Statistics
                </button>
              </nav>
            </header>

            <main className="app-main">
              {appState.currentView === 'menu' && (
                <MainMenu />
              )}
              
              {appState.currentView === 'game' && appState.currentGame && (
                <div className="game-view">
                  {renderGameComponent(appState.currentGame)}
                </div>
              )}
              
              {appState.currentView === 'statistics' && (
                <StatisticsView onNavigateToMenu={navigateToMenu} />
              )}
            </main>
            
            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
            <PerformanceToggle />
          </div>
        </NavigationProvider>
      </AccessibilityProvider>
    </ErrorBoundary>
  )
}

export default App
