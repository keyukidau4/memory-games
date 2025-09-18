import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { performanceMonitor, performanceBenchmarks, formatBytes, formatDuration } from '../utils/performance'

describe('Performance Monitoring', () => {
  beforeEach(() => {
    performanceMonitor.clearMetrics()
  })

  afterEach(() => {
    performanceMonitor.clearMetrics()
  })

  it('should track timing metrics correctly', () => {
    const metricName = 'test-metric'
    
    performanceMonitor.startTiming(metricName)
    
    // Simulate some work
    const start = performance.now()
    while (performance.now() - start < 10) {
      // Wait for at least 10ms
    }
    
    const duration = performanceMonitor.endTiming(metricName)
    
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBeGreaterThanOrEqual(10)
    
    const metrics = performanceMonitor.getMetrics()
    expect(metrics).toHaveLength(1)
    expect(metrics[0].name).toBe(metricName)
    expect(metrics[0].duration).toBe(duration)
  })

  it('should record simple metrics', () => {
    const metricName = 'simple-metric'
    const value = 42
    const metadata = { type: 'test' }
    
    performanceMonitor.recordMetric(metricName, value, metadata)
    
    const metric = performanceMonitor.getMetric(metricName)
    expect(metric).toBeDefined()
    expect(metric!.name).toBe(metricName)
    expect(metric!.startTime).toBe(value)
    expect(metric!.metadata).toEqual(metadata)
  })

  it('should track game-specific metrics', () => {
    const gameType = 'memory-match'
    
    performanceMonitor.trackGameLoad(gameType)
    
    // Simulate game loading time
    const start = performance.now()
    while (performance.now() - start < 5) {
      // Wait for at least 5ms
    }
    
    const loadTime = performanceMonitor.trackGameLoadComplete(gameType)
    
    expect(loadTime).toBeGreaterThan(0)
    expect(loadTime).toBeGreaterThanOrEqual(5)
  })

  it('should handle missing timing metrics gracefully', () => {
    const duration = performanceMonitor.endTiming('non-existent-metric')
    expect(duration).toBeNull()
  })

  it('should clear metrics correctly', () => {
    performanceMonitor.recordMetric('test1', 10)
    performanceMonitor.recordMetric('test2', 20)
    
    expect(performanceMonitor.getMetrics()).toHaveLength(2)
    
    performanceMonitor.clearMetrics()
    
    expect(performanceMonitor.getMetrics()).toHaveLength(0)
  })
})

describe('Performance Benchmarks', () => {
  it('should have reasonable benchmark values', () => {
    expect(performanceBenchmarks.gameLoadTime).toBeGreaterThan(0)
    expect(performanceBenchmarks.navigationTime).toBeGreaterThan(0)
    expect(performanceBenchmarks.interactionResponse).toBeGreaterThan(0)
    expect(performanceBenchmarks.memoryWarning).toBeGreaterThan(0)
    expect(performanceBenchmarks.memoryCritical).toBeGreaterThan(performanceBenchmarks.memoryWarning)
    expect(performanceBenchmarks.maxJSBundleSize).toBeGreaterThan(0)
    expect(performanceBenchmarks.maxCSSBundleSize).toBeGreaterThan(0)
  })
})

describe('Performance Utilities', () => {
  describe('formatBytes', () => {
    it('should format bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 Bytes')
      expect(formatBytes(1024)).toBe('1 KB')
      expect(formatBytes(1024 * 1024)).toBe('1 MB')
      expect(formatBytes(1536)).toBe('1.5 KB')
      expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB')
    })
  })

  describe('formatDuration', () => {
    it('should format duration correctly', () => {
      expect(formatDuration(500)).toBe('500.00ms')
      expect(formatDuration(1000)).toBe('1.00s')
      expect(formatDuration(1500)).toBe('1.50s')
      expect(formatDuration(0.5)).toBe('0.50ms')
    })
  })
})

describe('Memory Usage Monitoring', () => {
  it('should get memory usage if available', () => {
    const memoryUsage = performanceMonitor.getMemoryUsage()
    
    // Memory API might not be available in test environment
    if (memoryUsage) {
      expect(memoryUsage).toHaveProperty('usedJSHeapSize')
      expect(memoryUsage).toHaveProperty('totalJSHeapSize')
      expect(memoryUsage).toHaveProperty('jsHeapSizeLimit')
      expect(memoryUsage.usedJSHeapSize).toBeGreaterThanOrEqual(0)
      expect(memoryUsage.totalJSHeapSize).toBeGreaterThanOrEqual(memoryUsage.usedJSHeapSize)
    } else {
      expect(memoryUsage).toBeNull()
    }
  })
})

describe('Bundle Analysis', () => {
  it('should analyze bundle size', () => {
    const bundleAnalysis = performanceMonitor.analyzeBundleSize()
    
    expect(bundleAnalysis).toHaveProperty('totalJSSize')
    expect(bundleAnalysis).toHaveProperty('totalCSSSize')
    expect(bundleAnalysis).toHaveProperty('jsFiles')
    expect(bundleAnalysis).toHaveProperty('cssFiles')
    
    expect(bundleAnalysis.totalJSSize).toBeGreaterThanOrEqual(0)
    expect(bundleAnalysis.totalCSSSize).toBeGreaterThanOrEqual(0)
    expect(bundleAnalysis.jsFiles).toBeGreaterThanOrEqual(0)
    expect(bundleAnalysis.cssFiles).toBeGreaterThanOrEqual(0)
  })
})

describe('Performance Monitoring Integration', () => {
  it('should not interfere with normal app operation', () => {
    // Test that performance monitoring doesn't break normal functionality
    const startTime = performance.now()
    
    // Simulate app operations
    performanceMonitor.startTiming('app-operation')
    performanceMonitor.recordMetric('user-interaction', performance.now())
    performanceMonitor.trackGameLoad('test-game')
    
    const endTime = performance.now()
    const operationTime = endTime - startTime
    
    // Performance monitoring should be very fast
    expect(operationTime).toBeLessThan(10) // Less than 10ms
    
    // Should have recorded metrics
    const metrics = performanceMonitor.getMetrics()
    expect(metrics.length).toBeGreaterThan(0)
  })

  it('should handle errors gracefully', () => {
    // Test error handling
    expect(() => {
      performanceMonitor.endTiming('non-existent')
    }).not.toThrow()
    
    expect(() => {
      performanceMonitor.recordMetric('', 0)
    }).not.toThrow()
    
    expect(() => {
      performanceMonitor.getMemoryUsage()
    }).not.toThrow()
  })
})