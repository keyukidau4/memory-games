// Storage utility functions

import { StorageError } from '../types/errors';
import { STORAGE_KEYS } from './constants';

/**
 * Safely get item from localStorage with error handling
 */
export const getStorageItem = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    if (item === null) return defaultValue;
    return JSON.parse(item);
  } catch (error) {
    console.warn(`Failed to get storage item ${key}:`, error);
    return defaultValue;
  }
};

/**
 * Safely set item in localStorage with error handling
 */
export const setStorageItem = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to set storage item ${key}:`, error);
    throw new StorageError(`Failed to save data: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Remove item from localStorage
 */
export const removeStorageItem = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn(`Failed to remove storage item ${key}:`, error);
  }
};

/**
 * Clear all game-related data from localStorage
 */
export const clearAllGameData = (): void => {
  Object.values(STORAGE_KEYS).forEach(key => {
    removeStorageItem(key);
  });
};

/**
 * Check if localStorage is available
 */
export const isStorageAvailable = (): boolean => {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

/**
 * Get storage usage information
 */
export const getStorageUsage = (): { used: number; available: number } => {
  if (!isStorageAvailable()) {
    return { used: 0, available: 0 };
  }

  let used = 0;
  Object.values(STORAGE_KEYS).forEach(key => {
    const item = localStorage.getItem(key);
    if (item) {
      used += item.length;
    }
  });

  // Estimate available space (localStorage typically has 5-10MB limit)
  const estimated = 5 * 1024 * 1024; // 5MB in bytes
  return { used, available: estimated - used };
};

/**
 * Export all game data as JSON string
 */
export const exportGameData = (): string => {
  const data: Record<string, any> = {};
  
  Object.values(STORAGE_KEYS).forEach(key => {
    const item = localStorage.getItem(key);
    if (item) {
      try {
        data[key] = JSON.parse(item);
      } catch {
        data[key] = item;
      }
    }
  });

  return JSON.stringify(data, null, 2);
};

/**
 * Import game data from JSON string
 */
export const importGameData = (jsonData: string): void => {
  try {
    const data = JSON.parse(jsonData);
    
    Object.entries(data).forEach(([key, value]) => {
      if (Object.values(STORAGE_KEYS).includes(key as any)) {
        setStorageItem(key, value);
      }
    });
  } catch (error) {
    throw new StorageError(`Failed to import data: ${error instanceof Error ? error.message : 'Invalid JSON'}`);
  }
};