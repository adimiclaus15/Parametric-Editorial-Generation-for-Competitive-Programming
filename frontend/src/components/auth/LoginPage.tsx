import { useState } from 'react'
import { Button, FormGroup, InputGroup, Intent, Card, H2, Callout } from '@blueprintjs/core'
import { verifyToken } from '../../api/editorials'
import { useAuthStore } from '../../store/auth'

export function LoginPage() {
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const login = useAuthStore((s) => s.login)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await verifyToken(value)
      login(value)
    } catch {
      setError('Invalid secret. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <Card style={{ width: 380, padding: 32 }}>
        <H2 style={{ marginBottom: 8 }}>EditoriaLLM</H2>
        <p style={{ marginBottom: 24 }}>
          Enter the secret to access the editorial generator.
        </p>
        {error && (
          <Callout intent={Intent.DANGER} style={{ marginBottom: 16 }}>
            {error}
          </Callout>
        )}
        <form onSubmit={handleSubmit}>
          <FormGroup label="Secret">
            <InputGroup
              type="password"
              placeholder="Enter secret..."
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              large
            />
          </FormGroup>
          <Button
            type="submit"
            intent={Intent.PRIMARY}
            loading={loading}
            disabled={!value}
            fill
            large
          >
            Enter
          </Button>
        </form>
      </Card>
    </div>
  )
}
