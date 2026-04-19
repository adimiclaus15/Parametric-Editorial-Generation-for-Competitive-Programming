export type EditorialLength = 'short' | 'medium' | 'long'
export type MessageRole = 'user' | 'assistant'

export interface FileAttachment {
  type: string  // e.g. "C++", "Python", "statement"
  content: string
  description: string  // short human-readable label shown in the UI
}

export interface Parameters {
  length: EditorialLength
  language: string
  model: string
  message?: string
  template?: string  // template filename stem, e.g. "editorial"
}

export interface TemplateInfo {
  name: string
  content: string
}

export interface Message {
  role: MessageRole
  content: string
  timestamp: string
  generated: boolean
  error?: boolean   // local-only flag, not persisted to backend
  model?: string    // model that generated this message (assistant only)
}

export interface EditorialSummary {
  conversation_id: string
  created_at: string
  updated_at: string
  model: string
  language: string
  latest_editorial_preview: string
}

export interface EditorialFull {
  conversation_id: string
  created_at: string
  updated_at: string
  files: FileAttachment[]
  parameters: Parameters
  messages: Message[]
  latest_editorial: string
  pdf?: string | null  // base64-encoded PDF
}

export interface ModelInfo {
  id: string
  name: string
  description: string
}

// Request types
export interface GenerateNewEditorialRequest {
  token: string
  files: FileAttachment[]
  parameters: Parameters
}

export interface RegenerateRequest {
  token: string
  conversation_id: string
  parameters: Parameters
}

export interface SendMessageRequest {
  token: string
  conversation_id: string
  message: string
  generated: boolean
}
