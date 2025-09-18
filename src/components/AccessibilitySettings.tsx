import React, { useState } from 'react'
import { useAccessibilityContext } from '../contexts/AccessibilityContext'
import styles from '../styles/accessibility.module.css'
import componentStyles from '../styles/components.module.css'

interface AccessibilitySettingsProps {
  isOpen: boolean
  onClose: () => void
}

export const AccessibilitySettings: React.FC<AccessibilitySettingsProps> = ({ isOpen, onClose }) => {
  const { state, dispatch, announceToScreenReader } = useAccessibilityContext()


  if (!isOpen) return null

  const handleToggleHighContrast = () => {
    dispatch({ type: 'TOGGLE_HIGH_CONTRAST' })
    announceToScreenReader(
      state.highContrastMode ? 'High contrast mode disabled' : 'High contrast mode enabled',
      'assertive'
    )
  }

  const handleToggleReducedMotion = () => {
    dispatch({ type: 'TOGGLE_REDUCED_MOTION' })
    announceToScreenReader(
      state.reducedMotion ? 'Reduced motion disabled' : 'Reduced motion enabled',
      'assertive'
    )
  }

  const handleToggleColorBlindMode = () => {
    dispatch({ type: 'TOGGLE_COLOR_BLIND_MODE' })
    announceToScreenReader(
      state.colorBlindMode ? 'Color blind mode disabled' : 'Color blind mode enabled',
      'assertive'
    )
  }

  const handleFontSizeChange = (size: 'small' | 'medium' | 'large') => {
    dispatch({ type: 'SET_FONT_SIZE', payload: size })
    announceToScreenReader(`Font size changed to ${size}`, 'assertive')
  }

  const handleResetPreferences = () => {
    dispatch({ type: 'RESET_PREFERENCES' })
    announceToScreenReader('Accessibility preferences reset to defaults', 'assertive')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div 
      className={componentStyles.modal}
      role="dialog"
      aria-labelledby="accessibility-settings-title"
      aria-modal="true"
      onKeyDown={handleKeyDown}
    >
      <div className={componentStyles.modalContent}>
        <div className={componentStyles.cardHeader}>
          <h2 id="accessibility-settings-title" className={componentStyles.gameTitle}>
            Accessibility Settings
          </h2>
          <button
            className={`${componentStyles.button} ${componentStyles.buttonSecondary}`}
            onClick={onClose}
            aria-label="Close accessibility settings"
          >
            ✕
          </button>
        </div>

        <div className={componentStyles.cardBody}>
          <div className={styles.accessibleSection}>
            <h3>Visual Settings</h3>
            
            <div className={styles.settingGroup}>
              <label className={styles.settingLabel}>
                <input
                  type="checkbox"
                  checked={state.highContrastMode}
                  onChange={handleToggleHighContrast}
                  className={styles.accessibleInput}
                  aria-describedby="high-contrast-desc"
                />
                <span>High Contrast Mode</span>
              </label>
              <p id="high-contrast-desc" className={styles.settingDescription}>
                Increases contrast between text and background for better visibility
              </p>
            </div>

            <div className={styles.settingGroup}>
              <label className={styles.settingLabel}>
                <input
                  type="checkbox"
                  checked={state.colorBlindMode}
                  onChange={handleToggleColorBlindMode}
                  className={styles.accessibleInput}
                  aria-describedby="color-blind-desc"
                />
                <span>Color Blind Friendly Mode</span>
              </label>
              <p id="color-blind-desc" className={styles.settingDescription}>
                Adds patterns and shapes to color-coded elements
              </p>
            </div>

            <div className={styles.settingGroup}>
              <fieldset>
                <legend>Font Size</legend>
                <div className={styles.radioGroup}>
                  {(['small', 'medium', 'large'] as const).map((size) => (
                    <label key={size} className={styles.radioLabel}>
                      <input
                        type="radio"
                        name="fontSize"
                        value={size}
                        checked={state.fontSize === size}
                        onChange={() => handleFontSizeChange(size)}
                        className={styles.accessibleInput}
                      />
                      <span>{size.charAt(0).toUpperCase() + size.slice(1)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          <div className={styles.accessibleSection}>
            <h3>Motion Settings</h3>
            
            <div className={styles.settingGroup}>
              <label className={styles.settingLabel}>
                <input
                  type="checkbox"
                  checked={state.reducedMotion}
                  onChange={handleToggleReducedMotion}
                  className={styles.accessibleInput}
                  aria-describedby="reduced-motion-desc"
                />
                <span>Reduce Motion</span>
              </label>
              <p id="reduced-motion-desc" className={styles.settingDescription}>
                Minimizes animations and transitions that may cause discomfort
              </p>
            </div>
          </div>

          <div className={styles.accessibleSection}>
            <h3>Navigation Settings</h3>
            
            <div className={styles.settingGroup}>
              <div className={styles.statusIndicator}>
                <span>Keyboard Navigation:</span>
                <span className={state.keyboardNavigation ? styles.statusSuccess : styles.statusInfo}>
                  {state.keyboardNavigation ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className={styles.settingDescription}>
                Press Tab to activate keyboard navigation. Use Tab/Shift+Tab to navigate, Enter/Space to activate.
              </p>
            </div>
          </div>

          <div className={styles.accessibleSection}>
            <h3>Keyboard Shortcuts</h3>
            <dl className={styles.shortcutList}>
              <dt>Tab / Shift+Tab</dt>
              <dd>Navigate between interactive elements</dd>
              
              <dt>Enter / Space</dt>
              <dd>Activate buttons and links</dd>
              
              <dt>Arrow Keys</dt>
              <dd>Navigate within game grids</dd>
              
              <dt>Escape</dt>
              <dd>Close dialogs and return to previous screen</dd>
              
              <dt>Alt + A</dt>
              <dd>Open accessibility settings</dd>
            </dl>
          </div>
        </div>

        <div className={componentStyles.cardFooter}>
          <button
            className={`${componentStyles.button} ${componentStyles.buttonSecondary}`}
            onClick={handleResetPreferences}
          >
            Reset to Defaults
          </button>
          <button
            className={`${componentStyles.button} ${componentStyles.buttonPrimary}`}
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

export default AccessibilitySettings