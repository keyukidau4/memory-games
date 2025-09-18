import React, { useState, useEffect } from "react";
import type { GameType } from "../types";
import { useNavigation } from "../contexts/NavigationContext";
import { useAccessibilityContext } from "../contexts/AccessibilityContext";
import AccessibilitySettings from "./AccessibilitySettings";
import styles from "../styles/components.module.css";
import accessibilityStyles from "../styles/accessibility.module.css";

interface GameOption {
  type: GameType;
  title: string;
  description: string;
  icon: string;
}

const gameOptions: GameOption[] = [
  {
    type: "memory-match",
    title: "Memory Match",
    description: "Match pairs of cards to improve visual memory",
    icon: "🃏",
  },
  {
    type: "sequence-memory",
    title: "Sequence Memory",
    description: "Remember and repeat light patterns",
    icon: "💡",
  },
  {
    type: "number-recall",
    title: "Number Recall",
    description: "Memorize and recall number sequences",
    icon: "🔢",
  },
  {
    type: "word-memory",
    title: "Word Memory",
    description: "Remember lists of words",
    icon: "📝",
  },
  // {
  //   type: 'pattern-tap',
  //   title: 'Pattern Tap',
  //   description: 'Remember and tap spatial patterns',
  //   icon: '🎯'
  // },
  // {
  //   type: 'sound-memory',
  //   title: 'Sound Memory',
  //   description: 'Memorize sequences of sounds',
  //   icon: '🔊'
  // },
  {
    type: "color-sequence",
    title: "Color Sequence",
    description: "Remember and repeat color patterns",
    icon: "🌈",
  },
];

export const MainMenu: React.FC = () => {
  const { navigateToGame, navigateToStatistics } = useNavigation();
  const { state, announceToScreenReader } = useAccessibilityContext();
  const [showAccessibilitySettings, setShowAccessibilitySettings] =
    useState(false);

  const handleGameSelect = (gameType: GameType) => {
    announceToScreenReader(
      `Starting ${gameOptions.find((g) => g.type === gameType)?.title}`
    );
    navigateToGame(gameType);
  };

  const handleStatisticsClick = () => {
    announceToScreenReader("Opening statistics");
    navigateToStatistics();
  };

  const handleAccessibilitySettings = () => {
    setShowAccessibilitySettings(true);
    announceToScreenReader("Opening accessibility settings");
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "a") {
        e.preventDefault();
        handleAccessibilitySettings();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <a href="#main-content" className={accessibilityStyles.skipLink}>
        Skip to main content
      </a>

      <div className={styles.mainMenu} role="main" id="main-content">
        <div className={styles.menuHeader}>
          <h1>Choose Your Memory Challenge</h1>
          <p>Select a game to start training your memory skills</p>
        </div>

        <div
          className={styles.gameGrid}
          role="grid"
          aria-label="Memory games selection"
        >
          {gameOptions.map((game, index) => (
            <button
              key={game.type}
              className={`${styles.gameCard} ${
                accessibilityStyles.accessibleGameCard
              } ${
                state.highContrastMode ? accessibilityStyles.highContrast : ""
              }`}
              onClick={() => handleGameSelect(game.type)}
              aria-label={`Play ${game.title}: ${game.description}`}
              aria-describedby={`game-desc-${index}`}
              role="gridcell"
            >
              <div className={styles.gameIcon} aria-hidden="true">
                {game.icon}
              </div>
              <h3 className={styles.gameTitle}>{game.title}</h3>
              <p id={`game-desc-${index}`} className={styles.gameDescription}>
                {game.description}
              </p>
            </button>
          ))}
        </div>

        <div className={styles.menuActions}>
          <button
            className={`${styles.statisticsButton} ${accessibilityStyles.accessibleButton}`}
            onClick={handleStatisticsClick}
            aria-label="View your game statistics and performance history"
          >
            <span aria-hidden="true">📊</span> View Statistics
          </button>

          <button
            className={`${styles.statisticsButton} ${accessibilityStyles.accessibleButtonSecondary}`}
            onClick={handleAccessibilitySettings}
            aria-label="Open accessibility settings (Alt+A)"
            title="Alt+A"
          >
            <span aria-hidden="true">⚙️</span> Accessibility
          </button>
        </div>
      </div>

      <AccessibilitySettings
        isOpen={showAccessibilitySettings}
        onClose={() => setShowAccessibilitySettings(false)}
      />
    </>
  );
};

export default MainMenu;
