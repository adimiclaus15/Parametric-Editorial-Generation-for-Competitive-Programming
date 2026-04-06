import { useEffect, useRef, useState } from 'react'
import { Button, InputGroup, Intent, NonIdealState } from '@blueprintjs/core'
import { MessageBubble } from './MessageBubble'
import { ThinkingBubble } from './ThinkingBubble'
import type { ConversationState } from '../../store/conversations'
import type { ModelInfo } from '../../types/api'

interface Props {
  conversation: ConversationState
  models: ModelInfo[]
  onSendMessage: (text: string) => void
}

export function ChatPanel({ conversation, models, onSendMessage }: Props) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const messages = conversation.editorial?.messages ?? []

  const modelNameMap = Object.fromEntries(models.map((m) => [m.id, m.name]))

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, conversation.isLoading])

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
        {conversation.isLoading && <ThinkingBubble />}
        <div ref={bottomRef} />
      </div>

      <div style={{ borderTop: '1px solid #394b59', padding: '12px 16px', display: 'flex', gap: 8 }}>
        <InputGroup
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={conversation.conversationId ? 'Send a follow-up message...' : 'Generate an editorial first using the left panel'}
          disabled={conversation.isLoading || !conversation.conversationId}
          fill
          large
        />
        <Button
          intent={Intent.PRIMARY}
          onClick={handleSend}
          disabled={!input.trim() || conversation.isLoading || !conversation.conversationId}
          large
          icon="send-message"
        />
      </div>
    </div>
  )
}
