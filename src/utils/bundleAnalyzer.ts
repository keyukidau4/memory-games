// Bundle analysis utilities for development

interface BundleStats {
  totalSize: number
  gzippedSize: number
  chunks: ChunkInfo[]
  assets: AssetInfo[]
}

interface ChunkInfo {
  name: string
  size: number
  files: string[]
}

interface AssetInfo {
  name: string
  size: number
  type: 'js' | 'css' | 'image' | 'font' | 'other'
}

class BundleAnalyzer {
  private stats: BundleStats | null = null

  async analyzeBundleSize(): Promise<BundleStats> {
    try {
      // In a real implementation, this would analyze the webpack stats
      // For now, we'll use performance API to get resource information
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      
      const assets: AssetInfo[] = resources.map(resource => ({
        name: this.getAssetName(resource.name),
        size: resource.transferSize || resource.encodedBodySize || 0,
        type: this.getAssetType(resource.name)
      }))

      const totalSize = assets.reduce((sum, asset) => sum + asset.size, 0)
      
      // Estimate gzipped size (typically 70% of original)
      const gzippedSize = Math.round(totalSize * 0.7)

      const chunks: ChunkInfo[] = this.groupAssetsByChunk(assets)

      this.stats = {
        totalSize,
        gzippedSize,
        chunks,
        assets
      }

      return this.stats
    } catch (error) {
      console.error('Bundle analysis failed:', error)
      throw error
    }
  }

  private getAssetName(url: string): string {
    return url.split('/').pop() || url
  }

  private getAssetType(url: string): AssetInfo['type'] {
    if (url.includes('.js')) return 'js'
    if (url.includes('.css')) return 'css'
    if (url.match(/\.(png|jpg|jpeg|gif|svg|webp)$/)) return 'image'
    if (url.match(/\.(woff|woff2|ttf|eot)$/)) return 'font'
    return 'other'
  }

  private groupAssetsByChunk(assets: AssetInfo[]): ChunkInfo[] {
    const chunks: { [key: string]: ChunkInfo } = {}

    assets.forEach(asset => {
      let chunkName = 'main'
      
      // Try to determine chunk name from asset name
      if (asset.name.includes('vendor')) {
        chunkName = 'vendor'
      } else if (asset.name.includes('chunk')) {
        const match = asset.name.match(/chunk[.-](\w+)/)
        if (match) {
          chunkName = match[1]
        }
      }

      if (!chunks[chunkName]) {
        chunks[chunkName] = {
          name: chunkName,
          size: 0,
          files: []
        }
      }

      chunks[chunkName].size += asset.size
      chunks[chunkName].files.push(asset.name)
    })

    return Object.values(chunks)
  }

  generateReport(): string {
    if (!this.stats) {
      return 'No bundle analysis available. Run analyzeBundleSize() first.'
    }

    const { totalSize, gzippedSize, chunks, assets } = this.stats

    let report = '📦 Bundle Analysis Report\n'
    report += '========================\n\n'
    
    report += `Total Size: ${this.formatBytes(totalSize)}\n`
    report += `Gzipped Size: ${this.formatBytes(gzippedSize)}\n\n`

    report += 'Chunks:\n'
    report += '-------\n'
    chunks.forEach(chunk => {
      report += `${chunk.name}: ${this.formatBytes(chunk.size)} (${chunk.files.length} files)\n`
    })

    report += '\nLargest Assets:\n'
    report += '---------------\n'
    const largestAssets = assets
      .sort((a, b) => b.size - a.size)
      .slice(0, 10)
    
    largestAssets.forEach(asset => {
      report += `${asset.name}: ${this.formatBytes(asset.size)} (${asset.type})\n`
    })

    report += '\nOptimization Suggestions:\n'
    report += '------------------------\n'
    report += this.generateOptimizationSuggestions()

    return report
  }

  private generateOptimizationSuggestions(): string {
    if (!this.stats) return 'No data available for suggestions.'

    const suggestions: string[] = []
    const { totalSize, assets } = this.stats

    // Check total bundle size
    if (totalSize > 1024 * 1024) { // 1MB
      suggestions.push('• Consider code splitting to reduce initial bundle size')
    }

    // Check for large JavaScript files
    const largeJSFiles = assets.filter(a => a.type === 'js' && a.size > 200 * 1024)
    if (largeJSFiles.length > 0) {
      suggestions.push('• Large JavaScript files detected - consider lazy loading or splitting')
    }

    // Check for unoptimized images
    const largeImages = assets.filter(a => a.type === 'image' && a.size > 100 * 1024)
    if (largeImages.length > 0) {
      suggestions.push('• Large images detected - consider compression or WebP format')
    }

    // Check for duplicate dependencies
    const jsFiles = assets.filter(a => a.type === 'js')
    if (jsFiles.length > 5) {
      suggestions.push('• Multiple JavaScript chunks - check for duplicate dependencies')
    }

    if (suggestions.length === 0) {
      suggestions.push('• Bundle size looks good! No major optimizations needed.')
    }

    return suggestions.join('\n')
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // Performance recommendations
  getPerformanceRecommendations(): string[] {
    const recommendations: string[] = []

    // Check for performance API support
    if (!('PerformanceObserver' in window)) {
      recommendations.push('Performance monitoring limited - consider polyfills for older browsers')
    }

    // Check for service worker
    if (!('serviceWorker' in navigator)) {
      recommendations.push('Service Worker not supported - caching strategies limited')
    }

    // Check for intersection observer
    if (!('IntersectionObserver' in window)) {
      recommendations.push('IntersectionObserver not supported - lazy loading may be less efficient')
    }

    // Memory recommendations
    const memory = (performance as any).memory
    if (memory) {
      const usedMemory = memory.usedJSHeapSize
      const totalMemory = memory.totalJSHeapSize
      const memoryUsage = usedMemory / totalMemory

      if (memoryUsage > 0.8) {
        recommendations.push('High memory usage detected - consider memory optimization')
      }
    }

    return recommendations
  }
}

// Export singleton instance
export const bundleAnalyzer = new BundleAnalyzer()

// Development helper function
export const analyzeBundleInDev = async () => {
  if (process.env.NODE_ENV === 'development') {
    try {
      const stats = await bundleAnalyzer.analyzeBundleSize()
      console.log(bundleAnalyzer.generateReport())
      
      const recommendations = bundleAnalyzer.getPerformanceRecommendations()
      if (recommendations.length > 0) {
        console.log('\n🔧 Performance Recommendations:')
        recommendations.forEach(rec => console.log(`• ${rec}`))
      }
      
      return stats
    } catch (error) {
      console.error('Bundle analysis failed:', error)
    }
  }
}

// React hook for bundle analysis
import { useState } from 'react'

export const useBundleAnalyzer = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [stats, setStats] = useState<BundleStats | null>(null)

  const analyze = async () => {
    setIsAnalyzing(true)
    try {
      const result = await bundleAnalyzer.analyzeBundleSize()
      setStats(result)
      return result
    } catch (error) {
      console.error('Bundle analysis failed:', error)
      throw error
    } finally {
      setIsAnalyzing(false)
    }
  }

  return {
    analyze,
    isAnalyzing,
    stats,
    generateReport: () => bundleAnalyzer.generateReport(),
    getRecommendations: () => bundleAnalyzer.getPerformanceRecommendations()
  }
}