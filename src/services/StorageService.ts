import type { StorageSchema, GameResult, UserStats, GameType, GameConfig } from '../types';
import { StorageError } from '../types/errors';

export class StorageService {
    private static readonly STORAGE_KEY = 'memory-games-data';
    private static readonly VERSION = '1.0.0';

    private defaultSchema: StorageSchema = {
        userStats: {
            gamesPlayed: 0,
            bestScores: {} as Record<GameType, number>,
            averageScores: {} as Record<GameType, number>,
            totalPlayTime: 0,
            streaks: {} as Record<GameType, number>,
            lastPlayed: {} as Record<GameType, number>
        },
        gameResults: [],
        userPreferences: {
            soundEnabled: true,
            theme: 'light',
            difficulty: 'medium'
        },
        gameConfigs: {} as Record<GameType, GameConfig>
    };

    constructor() {
        this.initializeStorage();
    }

    // Initialize storage with default values if not exists
    private initializeStorage(): void {
        try {
            const existingData = this.getData();
            if (!existingData) {
                this.saveData(this.defaultSchema);
            }
        } catch (error) {
            throw new StorageError(`Failed to initialize storage: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Core storage operations
    private getData(): StorageSchema | null {
        try {
            const data = localStorage.getItem(StorageService.STORAGE_KEY);
            if (!data) return null;

            const parsed = JSON.parse(data);

            // Validate data structure
            if (!this.validateStorageData(parsed)) {
                throw new StorageError('Invalid storage data structure');
            }

            return parsed.data;
        } catch (error) {
            if (error instanceof StorageError) throw error;
            throw new StorageError(`Failed to retrieve data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private saveData(data: StorageSchema): void {
        try {
            const storageData = {
                version: StorageService.VERSION,
                timestamp: Date.now(),
                data
            };

            localStorage.setItem(StorageService.STORAGE_KEY, JSON.stringify(storageData));
        } catch (error) {
            throw new StorageError(`Failed to save data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private validateStorageData(data: any): boolean {
        return (
            data &&
            typeof data === 'object' &&
            data.version &&
            data.data &&
            typeof data.data === 'object'
        );
    }

    // Game results operations
    saveGameResult(result: GameResult): void {
        try {
            const data = this.getData() || this.defaultSchema;
            data.gameResults.push(result);

            // Keep only last 1000 results to prevent storage bloat
            if (data.gameResults.length > 1000) {
                data.gameResults = data.gameResults.slice(-1000);
            }

            this.updateUserStats(data, result);
            this.saveData(data);
        } catch (error) {
            throw new StorageError(`Failed to save game result: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    getGameResults(gameType?: GameType, limit?: number): GameResult[] {
        try {
            const data = this.getData();
            if (!data) return [];

            let results = data.gameResults;

            if (gameType) {
                results = results.filter(result => result.gameType === gameType);
            }

            // Sort by timestamp (most recent first)
            results.sort((a, b) => b.timestamp - a.timestamp);

            if (limit) {
                results = results.slice(0, limit);
            }

            return results;
        } catch (error) {
            throw new StorageError(`Failed to get game results: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // User statistics operations
    getUserStats(): UserStats {
        try {
            const data = this.getData();
            return data?.userStats || this.defaultSchema.userStats;
        } catch (error) {
            throw new StorageError(`Failed to get user stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private updateUserStats(data: StorageSchema, result: GameResult): void {
        const stats = data.userStats;
        const gameType = result.gameType;

        // Update games played
        stats.gamesPlayed++;

        // Update best scores
        if (!stats.bestScores[gameType] || result.score > stats.bestScores[gameType]) {
            stats.bestScores[gameType] = result.score;
        }

        // Update average scores
        const gameResults = data.gameResults.filter(r => r.gameType === gameType);
        const totalScore = gameResults.reduce((sum, r) => sum + r.score, 0) + result.score;
        stats.averageScores[gameType] = totalScore / (gameResults.length + 1);

        // Update total play time
        stats.totalPlayTime += result.duration;

        // Update streaks (simplified - consecutive games without mistakes)
        if (result.mistakes === 0) {
            stats.streaks[gameType] = (stats.streaks[gameType] || 0) + 1;
        } else {
            stats.streaks[gameType] = 0;
        }

        // Update last played
        stats.lastPlayed[gameType] = result.timestamp;
    }

    // User preferences operations
    getUserPreferences(): StorageSchema['userPreferences'] {
        try {
            const data = this.getData();
            return data?.userPreferences || this.defaultSchema.userPreferences;
        } catch (error) {
            throw new StorageError(`Failed to get user preferences: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    updateUserPreferences(preferences: Partial<StorageSchema['userPreferences']>): void {
        try {
            const data = this.getData() || this.defaultSchema;
            data.userPreferences = { ...data.userPreferences, ...preferences };
            this.saveData(data);
        } catch (error) {
            throw new StorageError(`Failed to update user preferences: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Game configuration operations
    getGameConfig(gameType: GameType): GameConfig | null {
        try {
            const data = this.getData();
            return data?.gameConfigs[gameType] || null;
        } catch (error) {
            throw new StorageError(`Failed to get game config: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    saveGameConfig(gameType: GameType, config: GameConfig): void {
        try {
            const data = this.getData() || this.defaultSchema;
            data.gameConfigs[gameType] = config;
            this.saveData(data);
        } catch (error) {
            throw new StorageError(`Failed to save game config: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Data management operations
    exportData(): string {
        try {
            const data = this.getData();
            if (!data) throw new StorageError('No data to export');

            return JSON.stringify({
                version: StorageService.VERSION,
                exportDate: new Date().toISOString(),
                data
            }, null, 2);
        } catch (error) {
            throw new StorageError(`Failed to export data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    importData(jsonData: string): void {
        try {
            const importedData = JSON.parse(jsonData);

            if (!importedData.data || !this.validateImportData(importedData.data)) {
                throw new StorageError('Invalid import data format');
            }

            this.saveData(importedData.data);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            throw new StorageError(`Failed to import data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private validateImportData(data: any): boolean {
        return (
            data &&
            typeof data === 'object' &&
            data.userStats &&
            Array.isArray(data.gameResults) &&
            data.userPreferences &&
            data.gameConfigs
        );
    }

    clearAllData(): void {
        try {
            localStorage.removeItem(StorageService.STORAGE_KEY);
            this.initializeStorage();
        } catch (error) {
            throw new StorageError(`Failed to clear data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Storage info and diagnostics
    getStorageInfo(): {
        totalSize: number;
        gameResultsCount: number;
        lastUpdated: number;
        version: string;
    } {
        try {
            const rawData = localStorage.getItem(StorageService.STORAGE_KEY);
            const data = this.getData();

            return {
                totalSize: rawData ? rawData.length : 0,
                gameResultsCount: data?.gameResults.length || 0,
                lastUpdated: data ? Math.max(...data.gameResults.map(r => r.timestamp), 0) : 0,
                version: StorageService.VERSION
            };
        } catch (error) {
            throw new StorageError(`Failed to get storage info: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    // Check if storage is available
    static isStorageAvailable(): boolean {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
            return true;
        } catch {
            return false;
        }
    }
}