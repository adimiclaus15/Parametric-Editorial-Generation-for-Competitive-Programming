import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, DialogBody, InputGroup, Intent, NonIdealState } from '@blueprintjs/core'
import { MessageBubble } from './MessageBubble'
import type { ConversationState } from '../../store/conversations'
import type { ModelInfo } from '../../types/api'

const PHRASES = [
  { text: 'Thinking...', color: '#48aff0' },
  { text: 'Optimizing...', color: '#3dcc91' },
  { text: 'Analyzing complexity...', color: '#a9d071' },
  { text: 'Implementing tractoare...', color: '#ffb366' },
  { text: 'Brute-forcing...', color: '#ff6e4a' },
  { text: 'Consulting the editorial board...', color: '#c274c2' },
  { text: 'Writing LaTeX...', color: '#ff66a1' },
  { text: 'Considering edge cases...', color: '#48aff0' },
]

interface Props {
  conversation: ConversationState
  models: ModelInfo[]
  onSendMessage: (text: string) => void
}

export function ChatPanel({ conversation, models, onSendMessage }: Props) {
  const [input, setInput] = useState('')
  const [rawOpen, setRawOpen] = useState(false)
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [phraseVisible, setPhraseVisible] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!conversation.isLoading) return
    const timer = setInterval(() => {
      setPhraseVisible(false)
      setTimeout(() => { setPhraseIdx((i) => (i + 1) % PHRASES.length); setPhraseVisible(true) }, 200)
    }, 1800)
    return () => clearInterval(timer)
  }, [conversation.isLoading])

  const messages = conversation.editorial?.messages ?? []
  const modelNameMap = Object.fromEntries(models.map((m) => [m.id, m.name]))

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, conversation.isLoading, conversation.inflightContent, conversation.inflightReasoning])

  const handleSend = () => {
    const text = input.trim()
    if (!text || conversation.isLoading) return
    setInput('')
    onSendMessage(text)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const rawJson = JSON.stringify(
    conversation.editorial
      ? {
          ...conversation.editorial,
          pdf: undefined,
          files: conversation.editorial.files.map((f) =>
            f.encoding === 'base64'
              ? { ...f, content: `<binary data: ${f.mime_type || 'application/octet-stream'}, ${Math.round(f.content.length * 0.75 / 1024)} KB>` }
              : f
          ),
        }
      : null,
    null,
    2,
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.length === 0 && !conversation.isLoading && (
          <NonIdealState
            icon="comment"
            title="No messages yet"
            description="Use the left panel to generate an editorial, or type a message below."
          />
        )}
        {messages.map((m, i) => (
          <MessageBubble
            key={i}
            message={m}
            modelName={m.model ? modelNameMap[m.model] : undefined}
          />
        ))}
        {(conversation.inflightReasoning != null || conversation.inflightContent != null) && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: 12 }}>
            {conversation.inflightReasoning != null && (() => {
              const collapsed = !!conversation.inflightContent
              return (
                <div style={{
                  maxWidth: '80%',
                  background: 'var(--bubble-reasoning-bg)', color: 'var(--bubble-reasoning-color)',
                  borderRadius: 6, padding: '6px 10px 2px', marginBottom: 4,
                  fontSize: 11, lineHeight: 1.5, fontStyle: 'italic', opacity: 0.85,
                  wordBreak: 'break-word',
                  ...(collapsed ? {
                    display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  } : { whiteSpace: 'pre-wrap' }),
                }}>
                  <span style={{ fontWeight: 600, fontSize: 10, opacity: 0.7, display: 'block', marginBottom: 2 }}>Reasoning</span>
                  {conversation.inflightReasoning}
                </div>
              )
            })()}
            {conversation.inflightContent != null && (
              <div style={{
                maxWidth: '80%',
                background: 'var(--bubble-ai-bg)', color: 'var(--bubble-ai-color)',
                borderRadius: 6, padding: '8px 12px 4px', marginBottom: 6,
                fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              }}>
                {conversation.inflightContent || <span style={{ opacity: 0.4 }}>Waiting for response…</span>}
              </div>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ borderTop: '1px solid #394b59', padding: '12px 16px', display: 'flex', gap: 8 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <InputGroup
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={conversation.isLoading ? ' ' : conversation.conversationId ? 'Send a follow-up message...' : 'Generate an editorial first using the left panel'}
            disabled={conversation.isLoading || !conversation.conversationId}
            fill
            large
          />
          {conversation.isLoading && (
            <span style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', fontSize: 14, fontStyle: 'italic',
              transition: 'opacity 0.2s ease, color 0.2s ease',
              opacity: phraseVisible ? 1 : 0,
              color: PHRASES[phraseIdx].color,
            }}>
              {PHRASES[phraseIdx].text}
            </span>
          )}
        </div>
        <Button
          onClick={() => setRawOpen(true)}
          disabled={!conversation.editorial}
          large
          icon="code"
          title="View raw conversation JSON"
        />
        <Button
          intent={Intent.PRIMARY}
          onClick={handleSend}
          disabled={!input.trim() || conversation.isLoading || !conversation.conversationId}
          large
          icon="send-message"
        />
      </div>

      <Dialog
        isOpen={rawOpen}
        onClose={() => setRawOpen(false)}
        title="Raw conversation"
        style={{ width: '75vw', maxWidth: 1000 }}
      >
        <DialogBody style={{ maxHeight: '80vh', overflowY: 'auto' }}>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 12, margin: 0 }}>
            {rawJson}
          </pre>
        </DialogBody>
      </Dialog>
    </div>
  )
}
