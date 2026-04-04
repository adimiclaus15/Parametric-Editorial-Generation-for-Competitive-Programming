import { useEffect } from 'react'
import { useAuthStore } from './store/auth'
import { LoginPage } from './components/auth/LoginPage'
import { AppShell } from './components/layout/AppShell'
import { useSystemTheme } from './hooks/useSystemTheme'

function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isDark = useSystemTheme() === 'dark'

  useEffect(() => {
    document.documentElement.setAttribute('data-bp-color-scheme', isDark ? 'dark' : 'light')
    document.documentElement.classList.toggle('bp6-dark', isDark)
  }, [isDark])

  return isAuthenticated ? <AppShell /> : <LoginPage />
}

export default App
