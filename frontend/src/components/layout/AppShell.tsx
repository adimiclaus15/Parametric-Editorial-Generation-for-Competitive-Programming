import { useEffect, useState } from 'react'
import {
  Button,
  ButtonGroup,
  Dialog,
  DialogBody,
  DialogFooter,
  Intent,
  Navbar,
  NavbarGroup,
  NavbarHeading,
} from '@blueprintjs/core'
import { ConversationPage } from '../conversation/ConversationPage'
import { useConversationsStore } from '../../store/conversations'
import { useAuthStore } from '../../store/auth'
import { useThemeStore, type ThemePreference } from '../../store/theme'
import { fetchModels, fetchTemplates } from '../../api/editorials'
import { AppToaster } from '../../AppToaster'

export function AppShell() {
  const { models, setModels, setTemplates, reset } = useConversationsStore()
  const logout = useAuthStore((s) => s.logout)
  const { preference, setPreference } = useThemeStore()
  const [newTaskOpen, setNewTaskOpen] = useState(false)

  const THEME_OPTIONS: { value: ThemePreference; icon: string; label: string }[] = [
    { value: 'light', icon: 'flash', label: 'Light' },
    { value: 'dark', icon: 'moon', label: 'Dark' },
    { value: 'auto', icon: 'desktop', label: 'Auto' },
  ]

  useEffect(() => {
    fetchModels()
      .then(setModels)
      .catch(() => AppToaster.show({ message: 'Failed to load models', intent: Intent.DANGER }))
    fetchTemplates()
      .then(setTemplates)
      .catch(() => {/* templates are optional, fail silently */})
  }, [setModels, setTemplates])

  const currentUrl = window.location.href

  const openInNewTab = () => {
    window.open(window.location.pathname, '_blank')
    setNewTaskOpen(false)
  }

  const replaceCurrent = () => {
    reset()
    window.history.replaceState(null, '', window.location.pathname)
    setNewTaskOpen(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <Navbar>
        <NavbarGroup>
          <NavbarHeading style={{ fontWeight: 700 }}>EditoriaLLM</NavbarHeading>
        </NavbarGroup>
        <NavbarGroup align="right">
          <Button minimal icon="add" text="New task" onClick={() => setNewTaskOpen(true)} style={{ marginRight: 8 }} />
          <ButtonGroup minimal style={{ marginRight: 8 }}>
            {THEME_OPTIONS.map((o) => (
              <Button
                key={o.value}
                icon={o.icon as any}
                title={o.label}
                active={preference === o.value}
                onClick={() => setPreference(o.value)}
              />
            ))}
          </ButtonGroup>
          <Button minimal icon="log-out" text="Log out" onClick={logout} />
        </NavbarGroup>
      </Navbar>

      <div style={{ flex: 1, overflow: 'hidden' }}>
        {models.length === 0 ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            Loading models…
          </div>
        ) : (
          <ConversationPage />
        )}
      </div>

      <Dialog
        isOpen={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title="New task"
        style={{ width: 480 }}
      >
        <DialogBody>
          <p style={{ marginBottom: 12 }}>
            Current conversation link:
          </p>
          <code
            style={{
              display: 'block',
              padding: '8px 10px',
              borderRadius: 4,
              fontSize: 12,
              wordBreak: 'break-all',
              background: 'var(--bp-surface-background-color-default-rest)',
              marginBottom: 16,
            }}
          >
            {currentUrl}
          </code>
          <p>Where do you want to open the new task?</p>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setNewTaskOpen(false)}>Cancel</Button>
              <Button icon="document-open" onClick={openInNewTab}>
                Open in new tab
              </Button>
              <Button icon="refresh" intent={Intent.PRIMARY} onClick={replaceCurrent}>
                Replace current
              </Button>
            </>
          }
        />
      </Dialog>
    </div>
  )
}
