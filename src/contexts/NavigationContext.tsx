import React, { createContext, useContext } from 'react'
import type { GameType } from '../types'

interface NavigationContextType {
  navigateToMenu: () => void
  navigateToGame: (gameType: GameType) => void
  navigateToStatistics: () => void
}

const NavigationContext = createContext<NavigationContextType | null>(null)

export const useNavigation = () => {
  const context = useContext(NavigationContext)
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider')
  }
  return context
}

export const NavigationProvider: React.FC<{
  children: React.ReactNode
  value: NavigationContextType
}> = ({ children, value }) => {
  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  )
}