import { useState } from 'react'
import { Tag, Dialog, DialogBody } from '@blueprintjs/core'
import type { Message } from '../../types/api'

const CLAMP_LINES = 3

interface Props {
  message: Message
  modelName?: string
}

const clampStyle: React.CSSProperties = {
  display: '-webkit-box',
  WebkitLineClamp: CLAMP_LINES,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
}

export function MessageBubble({ message, modelName }: Props) {
  const isUser = message.role === 'user'
  const isError = message.error === true
  const isAssistant = !isUser && !isError
  const [contentOpen, setContentOpen] = useState(false)
  const [reasoningOpen, setReasoningOpen] = useState(false)

  const label = isError ? 'Error' : isUser ? 'You' : (modelName ?? message.model ?? 'AI')

  const reasoningPreview = message.reasoning
    ? message.reasoning.split('\n').filter((l) => l.trim()).slice(0, 2).join('\n')
    : null

  const bubbleBg = isError
    ? 'var(--bubble-error-bg)'
    : isUser
    ? 'var(--bubble-user-bg)'
    : 'var(--bubble-ai-bg)'

  const bubbleColor = isError
    ? 'var(--bubble-error-color)'
    : isUser
    ? 'var(--bubble-user-color)'
    : 'var(--bubble-ai-color)'

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 12,
      }}
    >
      {/* Header */}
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

      {/* Reasoning snippet */}
      {isAssistant && reasoningPreview && (
        <>
          <div
            onClick={() => setReasoningOpen(true)}
            style={{
              maxWidth: '80%',
              padding: '6px 10px 2px',
              borderRadius: 6,
              background: 'var(--bubble-reasoning-bg)',
              color: 'var(--bubble-reasoning-color)',
              fontSize: 11,
              lineHeight: 1.5,
              wordBreak: 'break-word',
              cursor: 'pointer',
              marginBottom: 4,
              fontStyle: 'italic',
              opacity: 0.85,
              ...clampStyle,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600, opacity: 0.7, display: 'block', marginBottom: 2 }}>
              Reasoning
            </span>
            {reasoningPreview}
          </div>
          <Dialog
            isOpen={reasoningOpen}
            onClose={() => setReasoningOpen(false)}
            title="Reasoning"
            style={{ width: '70vw', maxWidth: 900 }}
          >
            <DialogBody style={{ maxHeight: '75vh', overflowY: 'auto' }}>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 12, margin: 0 }}>
                {message.reasoning}
              </pre>
            </DialogBody>
          </Dialog>
        </>
      )}

      {/* Content bubble */}
      <div
        onClick={() => setContentOpen(true)}
        style={{
          maxWidth: '80%',
          padding: '8px 12px 4px',
          borderRadius: 6,
          background: bubbleBg,
          color: bubbleColor,
          fontSize: 13,
          lineHeight: 1.5,
          wordBreak: 'break-word',
          cursor: 'pointer',
          ...clampStyle,
        }}
      >
        {message.content}
      </div>

      <Dialog
        isOpen={contentOpen}
        onClose={() => setContentOpen(false)}
        title={isUser ? 'Your message' : isError ? 'Error' : (modelName ?? message.model ?? 'AI response')}
        style={{ width: '70vw', maxWidth: 900 }}
      >
        <DialogBody style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 13, margin: 0 }}>
            {message.content}
          </pre>
        </DialogBody>
      </Dialog>
    </div>
  )
}
