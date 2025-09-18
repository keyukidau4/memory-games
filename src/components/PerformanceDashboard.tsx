import React, { useState, useEffect } from 'react'
import { usePerformanceMonitor } from '../utils/performance'
import { useBundleAnalyzer } from '../utils/bundleAnalyzer'
import './PerformanceDashboard.css'

interface PerformanceDashboardProps {
  isVisible: boolean
  onClose: () => void
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  isVisible,
  onClose
}) => {
  const { getMetrics } = usePerformanceMonitor()
  const { analyze, isAnalyzing, stats, generateReport, getRecommendations } = useBundleAnalyzer()
  const [activeTab, setActiveTab] = useState<'metrics' | 'bundle' | 'recommendations'>('metrics')
  const [metrics, setMetrics] = useState<any[]>([])

  useEffect(() => {
    if (isVisible) {
      setMetrics(getMetrics())
      const interval = setInterval(() => {
        setMetrics(getMetrics())
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [isVisible, getMetrics])

  const handleAnalyzeBundle = async () => {
    try {
      await analyze()
    } catch (error) {
      console.error('Bundle analysis failed:', error)
    }
  }

  if (!isVisible) return null

  return (
    <div className="performance-dashboard">
      <div className="dashboard-overlay" onClick={onClose} />
      <div className="dashboard-content">
        <div className="dashboard-header">
          <h2>Performance Dashboard</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="dashboard-tabs">
          <button
            className={`tab ${activeTab === 'metrics' ? 'active' : ''}`}
            onClick={() => setActiveTab('metrics')}
          >
            Metrics
          </button>
          <button
            className={`tab ${activeTab === 'bundle' ? 'active' : ''}`}
            onClick={() => setActiveTab('bundle')}
          >
            Bundle Analysis
          </button>
          <button
            className={`tab ${activeTab === 'recommendations' ? 'active' : ''}`}
            onClick={() => setActiveTab('recommendations')}
          >
            Recommendations
          </button>
        </div>

        <div className="dashboard-body">
          {activeTab === 'metrics' && (
            <div className="metrics-tab">
              <h3>Performance Metrics</h3>
              {metrics.length === 0 ? (
                <p>No metrics recorded yet. Start using the app to see performance data.</p>
              ) : (
                <div className="metrics-list">
                  {metrics.map((metric, index) => (
                    <div key={index} className="metric-item">
                      <div className="metric-name">{metric.name}</div>
                      <div className="metric-value">
                        {metric.duration ? `${metric.duration.toFixed(2)}ms` : 'N/A'}
                      </div>
                      {metric.metadata && (
                        <div className="metric-metadata">
                          {Object.entries(metric.metadata).map(([key, value]) => (
                            <span key={key} className="metadata-item">
                              {key}: {String(value)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bundle' && (
            <div className="bundle-tab">
              <div className="bundle-header">
                <h3>Bundle Analysis</h3>
                <button
                  className="analyze-button"
                  onClick={handleAnalyzeBundle}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? 'Analyzing...' : 'Analyze Bundle'}
                </button>
              </div>
              
              {stats ? (
                <div className="bundle-results">
                  <pre className="bundle-report">{generateReport()}</pre>
                </div>
              ) : (
                <p>Click "Analyze Bundle" to see bundle size information.</p>
              )}
            </div>
          )}

          {activeTab === 'recommendations' && (
            <div className="recommendations-tab">
              <h3>Performance Recommendations</h3>
              <div className="recommendations-list">
                {getRecommendations().map((recommendation, index) => (
                  <div key={index} className="recommendation-item">
                    {recommendation}
                  </div>
                ))}
              </div>
              
              <div className="general-tips">
                <h4>General Performance Tips</h4>
                <ul>
                  <li>Use lazy loading for game components to reduce initial bundle size</li>
                  <li>Implement service worker for caching static assets</li>
                  <li>Optimize images with WebP format and appropriate compression</li>
                  <li>Use React.memo() for components that don't need frequent re-renders</li>
                  <li>Implement virtual scrolling for large lists</li>
                  <li>Use CSS containment for better rendering performance</li>
                  <li>Monitor memory usage and clean up event listeners</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Development-only performance toggle
export const PerformanceToggle: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false)

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  return (
    <>
      <button
        className="performance-toggle"
        onClick={() => setIsVisible(true)}
        title="Open Performance Dashboard"
      >
        📊
      </button>
      <PerformanceDashboard
        isVisible={isVisible}
        onClose={() => setIsVisible(false)}
      />
    </>
  )
}