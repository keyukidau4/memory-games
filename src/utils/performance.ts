// Performance monitoring utilities

interface PerformanceMetrics {
  name: string
  startTime: number
  endTime?: number
  duration?: number
  metadata?: Record<string, any>
}

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetrics> = new Map()
  private observers: PerformanceObserver[] = []

  constructor() {
    this.initializeObservers()
  }

  private initializeObservers() {
    // Monitor navigation timing
    if ('PerformanceObserver' in window) {
      try {
        const navigationObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries()
          entries.forEach((entry) => {
            if (entry.entryType === 'navigation') {
              this.recordNavigationMetrics(entry as PerformanceNavigationTiming)
            }
          })
        })
        navigationObserver.observe({ entryTypes: ['navigation'] })
        this.observers.push(navigationObserver)

        // Monitor resource loading
        const resourceObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries()
          entries.forEach((entry) => {
            if (entry.entryType === 'resource') {
              this.recordResourceMetrics(entry as PerformanceResourceTiming)
            }
          })
        })
        resourceObserver.observe({ entryTypes: ['resource'] })
        this.observers.push(resourceObserver)

        // Monitor long tasks
        const longTaskObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries()
          entries.forEach((entry) => {
            if (entry.entryType === 'longtask') {
              this.recordLongTask(entry)
            }
          })
        })
        longTaskObserver.observe({ entryTypes: ['longtask'] })
        this.observers.push(longTaskObserver)
      } catch (error) {
        console.warn('Performance monitoring not fully supported:', error)
      }
    }
  }

  private recordNavigationMetrics(entry: PerformanceNavigationTiming) {
    const metrics = {
      domContentLoaded: entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart,
      loadComplete: entry.loadEventEnd - entry.loadEventStart,
      domInteractive: entry.domInteractive - entry.navigationStart,
      firstPaint: this.getFirstPaint(),
      firstContentfulPaint: this.getFirstContentfulPaint()
    }

    console.log('Navigation Performance:', metrics)
    this.recordMetric('navigation', performance.now(), metrics)
  }

  private recordResourceMetrics(entry: PerformanceResourceTiming) {
    // Only log slow resources (>100ms)
    if (entry.duration > 100) {
      console.log(`Slow resource: ${entry.name} took ${entry.duration.toFixed(2)}ms`)
    }
  }

  private recordLongTask(entry: PerformanceEntry) {
    console.warn(`Long task detected: ${entry.duration.toFixed(2)}ms`)
    this.recordMetric('longtask', entry.startTime, {
      duration: entry.duration,
      name: entry.name
    })
  }

  private getFirstPaint(): number | null {
    const paintEntries = performance.getEntriesByType('paint')
    const firstPaint = paintEntries.find(entry => entry.name === 'first-paint')
    return firstPaint ? firstPaint.startTime : null
  }

  private getFirstContentfulPaint(): number | null {
    const paintEntries = performance.getEntriesByType('paint')
    const fcp = paintEntries.find(entry => entry.name === 'first-contentful-paint')
    return fcp ? fcp.startTime : null
  }

  // Public API
  startTiming(name: string, metadata?: Record<string, any>) {
    const startTime = performance.now()
    this.metrics.set(name, {
      name,
      startTime,
      metadata
    })
    return startTime
  }

  endTiming(name: string): number | null {
    const metric = this.metrics.get(name)
    if (!metric) {
      console.warn(`No timing started for: ${name}`)
      return null
    }

    const endTime = performance.now()
    const duration = endTime - metric.startTime

    metric.endTime = endTime
    metric.duration = duration

    console.log(`Performance: ${name} took ${duration.toFixed(2)}ms`, metric.metadata)
    return duration
  }

  recordMetric(name: string, value: number, metadata?: Record<string, any>) {
    this.metrics.set(name, {
      name,
      startTime: value,
      endTime: value,
      duration: 0,
      metadata
    })
  }

  getMetrics(): PerformanceMetrics[] {
    return Array.from(this.metrics.values())
  }

  getMetric(name: string): PerformanceMetrics | undefined {
    return this.metrics.get(name)
  }

  clearMetrics() {
    this.metrics.clear()
  }

  // Memory usage monitoring
  getMemoryUsage(): any {
    if ('memory' in performance) {
      return {
        usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
        totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
        jsHeapSizeLimit: (performance as any).memory.jsHeapSizeLimit
      }
    }
    return null
  }

  // Bundle size analysis
  analyzeBundleSize() {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const jsResources = resources.filter(r => r.name.includes('.js'))
    const cssResources = resources.filter(r => r.name.includes('.css'))

    const totalJSSize = jsResources.reduce((sum, r) => sum + (r.transferSize || 0), 0)
    const totalCSSSize = cssResources.reduce((sum, r) => sum + (r.transferSize || 0), 0)

    console.log('Bundle Analysis:', {
      totalJSSize: `${(totalJSSize / 1024).toFixed(2)} KB`,
      totalCSSSize: `${(totalCSSSize / 1024).toFixed(2)} KB`,
      jsFiles: jsResources.length,
      cssFiles: cssResources.length
    })

    return {
      totalJSSize,
      totalCSSSize,
      jsFiles: jsResources.length,
      cssFiles: cssResources.length
    }
  }

  // Game-specific performance tracking
  trackGameLoad(gameType: string) {
    this.startTiming(`game-load-${gameType}`, { gameType })
  }

  trackGameLoadComplete(gameType: string) {
    return this.endTiming(`game-load-${gameType}`)
  }

  trackGameInteraction(gameType: string, interaction: string) {
    this.recordMetric(`game-interaction-${gameType}-${interaction}`, performance.now(), {
      gameType,
      interaction
    })
  }

  // Cleanup
  destroy() {
    this.observers.forEach(observer => observer.disconnect())
    this.observers = []
    this.metrics.clear()
  }
}

// Create singleton instance
export const performanceMonitor = new PerformanceMonitor()

// React hook for performance monitoring
export const usePerformanceMonitor = () => {
  return {
    startTiming: performanceMonitor.startTiming.bind(performanceMonitor),
    endTiming: performanceMonitor.endTiming.bind(performanceMonitor),
    recordMetric: performanceMonitor.recordMetric.bind(performanceMonitor),
    getMetrics: performanceMonitor.getMetrics.bind(performanceMonitor),
    trackGameLoad: performanceMonitor.trackGameLoad.bind(performanceMonitor),
    trackGameLoadComplete: performanceMonitor.trackGameLoadComplete.bind(performanceMonitor),
    trackGameInteraction: performanceMonitor.trackGameInteraction.bind(performanceMonitor)
  }
}

// Performance benchmarks
export const performanceBenchmarks = {
  // Target metrics (in milliseconds)
  gameLoadTime: 1000, // Games should load within 1 second
  navigationTime: 200, // Navigation should be under 200ms
  interactionResponse: 100, // UI interactions should respond within 100ms
  
  // Memory thresholds (in bytes)
  memoryWarning: 50 * 1024 * 1024, // 50MB
  memoryCritical: 100 * 1024 * 1024, // 100MB
  
  // Bundle size targets (in bytes)
  maxJSBundleSize: 500 * 1024, // 500KB
  maxCSSBundleSize: 100 * 1024, // 100KB
}

// Utility functions
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export const formatDuration = (ms: number): string => {
  if (ms < 1000) return `${ms.toFixed(2)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}