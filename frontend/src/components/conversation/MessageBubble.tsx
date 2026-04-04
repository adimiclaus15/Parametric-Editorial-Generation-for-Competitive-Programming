import { Tag } from '@blueprintjs/core'
import type { Message } from '../../types/api'

interface Props {
  message: Message
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === 'user'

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
        {message.generated && (
          <Tag minimal style={{ fontSize: 10 }}>auto</Tag>
        )}
        <Tag
          minimal
          intent={isUser ? 'primary' : 'success'}
          style={{ fontSize: 10 }}
        >
          {isUser ? 'You' : 'AI'}
        </Tag>
      </div>
      <div
        style={{
          maxWidth: '80%',
          padding: '8px 12px',
          borderRadius: 6,
          background: isUser ? '#2d72d2' : '#2f343c',
          color: isUser ? '#fff' : '#f5f8fa',
          fontSize: 13,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {message.content.length > 300
          ? message.content.slice(0, 300) + '…'
          : message.content}
      </div>
    </div>
  )
}
