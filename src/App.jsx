import { useEffect, useState } from 'react'
import GameArena from './components/arena/GameArena.jsx'
import './App.css'

const THEME_STORAGE_KEY = 'skillsprint_theme'

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
  } catch (error) {
    console.warn('Theme preference could not be loaded:', error)
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.style.colorScheme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.warn('Theme preference could not be saved:', error)
    }
  }, [theme])

  function toggleTheme() {
    setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className="app-theme" data-theme={theme}>
      <GameArena theme={theme} onToggleTheme={toggleTheme} />
    </div>
  )
}

export default App