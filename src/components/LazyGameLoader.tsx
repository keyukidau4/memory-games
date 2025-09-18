import React, { Suspense, lazy } from 'react'
import type { GameType } from '../types'

// Lazy load all game components
const MemoryMatch = lazy(() => import('./MemoryMatch'))
const SequenceMemory = lazy(() => import('./SequenceMemory'))
const NumberRecall = lazy(() => import('./NumberRecall'))
const WordMemory = lazy(() => import('./WordMemory'))
const PatternTap = lazy(() => import('./PatternTap'))
const SoundMemory = lazy(() => import('./SoundMemory'))
const ColorSequence = lazy(() => import('./ColorSequence'))

// Loading component
const GameLoadingSpinner: React.FC<{ gameType: GameType }> = ({ gameType }) => {
  const getGameTitle = (type: GameType): string => {
    const titleMap: Record<GameType, string> = {
      'memory-match': 'Memory Match',
      'sequence-memory': 'Sequence Memory',
      'number-recall': 'Number Recall',
      'word-memory': 'Word Memory',
      'pattern-tap': 'Pattern Tap',
      'sound-memory': 'Sound Memory',
      'color-sequence': 'Color Sequence'
    }
    return titleMap[type] || 'Game'
  }

  return (
    <div className="game-loading">
      <div className="loading-spinner"></div>
      <p>Loading {getGameTitle(gameType)}...</p>
      <div className="loading-progress">
        <div className="progress-bar">
          <div className="progress-fill"></div>
        </div>
      </div>
    </div>
  )
}

// Error boundary for lazy loaded components
interface LazyErrorBoundaryState {
  hasError: boolean
  error?: Error
}

class LazyErrorBoundary extends React.Component<
  { children: React.ReactNode; gameType: GameType; onRetry: () => void },
  LazyErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; gameType: GameType; onRetry: () => void }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): LazyErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Lazy loading error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="lazy-load-error">
          <h3>Failed to load game</h3>
          <p>There was an error loading {this.props.gameType}.</p>
          <div className="error-actions">
            <button 
              onClick={() => {
                this.setState({ hasError: false, error: undefined })
                this.props.onRetry()
              }}
              className="retry-button"
            >
              Try Again
            </button>
            <button 
              onClick={() => window.location.reload()}
              className="reload-button"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

interface LazyGameLoaderProps {
  gameType: GameType
  onGameComplete: (result: any) => void
  onGameExit: () => void
}

export const LazyGameLoader: React.FC<LazyGameLoaderProps> = ({ 
  gameType, 
  onGameComplete, 
  onGameExit 
}) => {
  const [retryKey, setRetryKey] = React.useState(0)

  const handleRetry = () => {
    setRetryKey(prev => prev + 1)
  }

  const renderGame = () => {
    const commonProps = { onGameComplete, onGameExit }

    switch (gameType) {
      case 'memory-match':
        return <MemoryMatch {...commonProps} />
      case 'sequence-memory':
        return <SequenceMemory {...commonProps} />
      case 'number-recall':
        return <NumberRecall {...commonProps} />
      case 'word-memory':
        return <WordMemory {...commonProps} />
      case 'pattern-tap':
        return <PatternTap {...commonProps} />
      case 'sound-memory':
        return <SoundMemory {...commonProps} />
      case 'color-sequence':
        return <ColorSequence {...commonProps} />
      default:
        return (
          <div className="game-not-found">
            <h2>Game Not Found</h2>
            <p>The game "{gameType}" is not available.</p>
            <button onClick={onGameExit}>Return to Menu</button>
          </div>
        )
    }
  }

  return (
    <LazyErrorBoundary gameType={gameType} onRetry={handleRetry}>
      <Suspense 
        key={retryKey} 
        fallback={<GameLoadingSpinner gameType={gameType} />}
      >
        {renderGame()}
      </Suspense>
    </LazyErrorBoundary>
  )
}

export default LazyGameLoader