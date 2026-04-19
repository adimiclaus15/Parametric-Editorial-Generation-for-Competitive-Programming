import { useState } from 'react'
import { Tag, Dialog, DialogBody } from '@blueprintjs/core'
import type { Message } from '../../types/api'

const CLAMP_LINES = 3
const LINE_HEIGHT = 1.5  // must match the style below
const FONT_SIZE = 13     // px

interface Props {
  message: Message
  modelName?: string  // display name looked up from models list
}

export function MessageBubble({ message, modelName }: Props) {
  const isUser = message.role === 'user'
  const isError = message.error === true
  const isAssistant = !isUser && !isError
  const [open, setOpen] = useState(false)

  const label = isError ? 'Error' : isUser ? 'You' : (modelName ?? message.model ?? 'AI')

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: '#5c7080' }}>
          {new Date(message.timestamp).toLocaleTimeString()}
        </span>
        {message.generated && !isError && (
          <Tag minimal style={{ fontSize: 10 }}>auto</Tag>
        )}
        <Tag
          minimal
          intent={isError ? 'danger' : isUser ? 'primary' : 'success'}
          style={{ fontSize: 10 }}
          title={isAssistant ? (message.model ?? '') : undefined}
        >
          {label}
        </Tag>
      </div>

      <div
        onClick={isAssistant ? () => setOpen(true) : undefined}
        style={{
          maxWidth: '80%',
          padding: '8px 12px',
          borderRadius: 6,
          background: isError ? 'var(--bubble-error-bg)' : isUser ? 'var(--bubble-user-bg)' : 'var(--bubble-ai-bg)',
          color: isError ? 'var(--bubble-error-color)' : isUser ? 'var(--bubble-user-color)' : 'var(--bubble-ai-color)',
          fontSize: FONT_SIZE,
          lineHeight: LINE_HEIGHT,
          wordBreak: 'break-word',
          cursor: isAssistant ? 'pointer' : 'default',
          overflow: 'hidden',
          ...(isAssistant
            ? { maxHeight: `${CLAMP_LINES * LINE_HEIGHT * FONT_SIZE}px` }
            : { whiteSpace: 'pre-wrap' }),
        }}
      >
        {message.content}
      </div>

      {isAssistant && (
        <Dialog
          isOpen={open}
          onClose={() => setOpen(false)}
          title={modelName ?? message.model ?? 'AI response'}
          style={{ width: '70vw', maxWidth: 900 }}
        >
          <DialogBody style={{ maxHeight: '75vh', overflowY: 'auto' }}>
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 13 }}>
              {message.content}
            </pre>
          </DialogBody>
        </Dialog>
      )}
    </div>
  )
}
