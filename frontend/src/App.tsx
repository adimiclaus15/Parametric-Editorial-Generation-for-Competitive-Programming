import { useAuthStore } from './store/auth'
import { LoginPage } from './components/auth/LoginPage'
import { AppShell } from './components/layout/AppShell'
import './store/theme'  // ensure theme store initializes and applies on load

function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? <AppShell /> : <LoginPage />
}

export default App
