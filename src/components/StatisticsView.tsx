import React, { useState, useEffect, useMemo } from "react";
import type { GameType, GameResult, UserStats } from "../types";
import { StorageService } from "../services/StorageService";
import { GameStatsCard } from "./GameStatsCard";
import { PerformanceChart } from "./PerformanceChart";
import { TrendAnalysis } from "./TrendAnalysis";
import "./StatisticsView.css";

interface StatisticsViewProps {
  onNavigateToMenu: () => void;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  onNavigateToMenu,
}) => {
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [selectedGame, setSelectedGame] = useState<GameType | "all">("all");
  const [timeRange, setTimeRange] = useState<"week" | "month" | "all">("month");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const storageService = useMemo(() => new StorageService(), []);

  // Game type display names
  const gameDisplayNames: Record<GameType, string> = {
    "memory-match": "Memory Match",
    "sequence-memory": "Sequence Memory",
    "number-recall": "Number Recall",
    "word-memory": "Word Memory",
    "pattern-tap": "Pattern Tap",
    "sound-memory": "Sound Memory",
    "color-sequence": "Color Sequence",
  };

  // Load statistics data
  useEffect(() => {
    const loadStatistics = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const stats = storageService.getUserStats();
        const results = storageService.getGameResults();

        setUserStats(stats);
        setGameResults(results);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load statistics"
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadStatistics();
  }, [storageService]);

  // Filter results based on selected game and time range
  const filteredResults = useMemo(() => {
    let filtered = gameResults;

    // Filter by game type
    if (selectedGame !== "all") {
      filtered = filtered.filter((result) => result.gameType === selectedGame);
    }

    // Filter by time range
    const now = Date.now();
    const timeRangeMs = {
      week: 7 * 24 * 60 * 60 * 1000,
      month: 30 * 24 * 60 * 60 * 1000,
      all: Infinity,
    }[timeRange];

    if (timeRangeMs !== Infinity) {
      filtered = filtered.filter(
        (result) => now - result.timestamp <= timeRangeMs
      );
    }

    return filtered.sort((a, b) => b.timestamp - a.timestamp);
  }, [gameResults, selectedGame, timeRange]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (!userStats || filteredResults.length === 0) {
      return {
        totalGames: 0,
        averageScore: 0,
        averageAccuracy: 0,
        totalPlayTime: 0,
        bestScore: 0,
        improvementRate: 0,
      };
    }

    const totalGames = filteredResults.length;
    const averageScore =
      filteredResults.reduce((sum, r) => sum + r.score, 0) / totalGames;
    const averageAccuracy =
      filteredResults.reduce((sum, r) => sum + r.accuracy, 0) / totalGames;
    const totalPlayTime = filteredResults.reduce(
      (sum, r) => sum + r.duration,
      0
    );
    const bestScore = Math.max(...filteredResults.map((r) => r.score));

    // Calculate improvement rate (comparing first half vs second half of results)
    let improvementRate = 0;
    if (totalGames >= 4) {
      const halfPoint = Math.floor(totalGames / 2);
      const firstHalf = filteredResults.slice(-halfPoint);
      const secondHalf = filteredResults.slice(0, halfPoint);

      const firstHalfAvg =
        firstHalf.reduce((sum, r) => sum + r.score, 0) / firstHalf.length;
      const secondHalfAvg =
        secondHalf.reduce((sum, r) => sum + r.score, 0) / secondHalf.length;

      improvementRate = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;
    }

    return {
      totalGames,
      averageScore: Math.round(averageScore),
      averageAccuracy: Math.round(averageAccuracy * 100),
      totalPlayTime: Math.round(totalPlayTime / 1000), // Convert to seconds
      bestScore,
      improvementRate: Math.round(improvementRate),
    };
  }, [userStats, filteredResults]);

  // Format play time
  const formatPlayTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  if (isLoading) {
    return (
      <div className="statistics-view loading">
        <div className="loading-spinner"></div>
        <p>Loading statistics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="statistics-view error">
        <h2>Error Loading Statistics</h2>
        <p>{error}</p>
        <button onClick={onNavigateToMenu} className="btn-primary">
          Back to Menu
        </button>
      </div>
    );
  }

  if (!userStats || gameResults.length === 0) {
    return (
      <div className="statistics-view empty">
        <h2>No Statistics Available</h2>
        <p>Play some games to see your statistics here!</p>
        <button onClick={onNavigateToMenu} className="btn-primary">
          Start Playing
        </button>
      </div>
    );
  }

  return (
    <div className="statistics-view">
      <header className="statistics-header">
        <h2>Your Statistics</h2>
        <button onClick={onNavigateToMenu} className="btn-secondary">
          Back to Menu
        </button>
      </header>

      {/* Filter Controls */}
      <div className="statistics-filters">
        <div className="filter-group">
          <label htmlFor="game-filter">Game:</label>
          <select
            id="game-filter"
            value={selectedGame}
            onChange={(e) =>
              setSelectedGame(e.target.value as GameType | "all")
            }
          >
            <option value="all">All Games</option>
            {Object.entries(gameDisplayNames).map(([gameType, displayName]) => (
              <option key={gameType} value={gameType}>
                {displayName}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="time-filter">Time Range:</label>
          <select
            id="time-filter"
            value={timeRange}
            onChange={(e) =>
              setTimeRange(e.target.value as "week" | "month" | "all")
            }
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="statistics-summary">
        <div className="summary-card">
          <h3>Games Played</h3>
          <div className="summary-value">{summaryStats.totalGames}</div>
        </div>
        <div className="summary-card">
          <h3>Average Score</h3>
          <div className="summary-value">{summaryStats.averageScore}</div>
        </div>
        <div className="summary-card">
          <h3>Average Accuracy</h3>
          <div className="summary-value">{summaryStats.averageAccuracy}%</div>
        </div>
        <div className="summary-card">
          <h3>Total Play Time</h3>
          <div className="summary-value">
            {formatPlayTime(summaryStats.totalPlayTime)}
          </div>
        </div>
        <div className="summary-card">
          <h3>Best Score</h3>
          <div className="summary-value">{summaryStats.bestScore}</div>
        </div>
        <div className="summary-card">
          <h3>Improvement</h3>
          <div
            className={`summary-value ${
              summaryStats.improvementRate >= 0 ? "positive" : "negative"
            }`}
          >
            {summaryStats.improvementRate >= 0 ? "+" : ""}
            {summaryStats.improvementRate}%
          </div>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="statistics-section">
        <h3>Performance Over Time</h3>
        <PerformanceChart results={filteredResults} gameType={selectedGame} />
      </div>

      {/* Game-specific Statistics */}
      {selectedGame === "all" ? (
        <div className="statistics-section">
          <h3>Game Statistics</h3>
          <div className="game-stats-grid">
            {Object.entries(gameDisplayNames).map(([gameType, displayName]) => {
              const filteredGameResults = gameResults.filter(
                (r) => r.gameType === gameType
              );
              if (filteredGameResults.length === 0) return null;

              return (
                <GameStatsCard
                  key={gameType}
                  gameType={gameType as GameType}
                  displayName={displayName}
                  results={filteredGameResults}
                  userStats={userStats}
                />
              );
            })}
          </div>
        </div>
      ) : (
        <div className="statistics-section">
          <h3>{gameDisplayNames[selectedGame as GameType]} Statistics</h3>
          <GameStatsCard
            gameType={selectedGame as GameType}
            displayName={gameDisplayNames[selectedGame as GameType]}
            results={filteredResults}
            userStats={userStats}
            detailed={true}
          />
        </div>
      )}

      {/* Trend Analysis */}
      {/* <div className="statistics-section">
        <h3>Trend Analysis</h3>
        <TrendAnalysis 
          results={filteredResults}
          gameType={selectedGame}
        />
      </div> */}

      {/* Recent Games */}
      <div className="statistics-section">
        <h3>Recent Games</h3>
        <div className="recent-games">
          {filteredResults.slice(0, 10).map((result, index) => (
            <div
              key={`${result.gameType}-${result.timestamp}-${index}`}
              className="recent-game"
            >
              <div className="game-info">
                <span className="game-name">
                  {gameDisplayNames[result.gameType]}
                </span>
                <span className="game-date">
                  {new Date(result.timestamp).toLocaleDateString()}
                </span>
              </div>
              <div className="game-stats">
                <span className="score">Score: {result.score}</span>
                <span className="level">Level: {result.level}</span>
                <span className="accuracy">
                  Accuracy: {Math.round(result.accuracy * 100)}%
                </span>
                <span className="duration">
                  Time: {Math.round(result.duration / 1000)}s
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
