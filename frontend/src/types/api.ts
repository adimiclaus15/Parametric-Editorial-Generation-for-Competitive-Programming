export type EditorialLength = 'short' | 'medium' | 'long'
export type MessageRole = 'user' | 'assistant'

export interface FileAttachment {
  type: string  // e.g. "C++", "Python", "statement"
  content: string  // text, or base64-encoded bytes when encoding="base64"
  description: string
  encoding?: string   // "text" (default) or "base64"
  mime_type?: string  // e.g. "application/pdf"
}

export interface Parameters {
  length: EditorialLength
  language: string
  model: string
  message?: string
  template?: string
  tags?: string[]
  audience?: string
  temperature?: number
  seed?: number
  reasoning_effort?: string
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
  error?: boolean     // local-only flag, not persisted to backend
  model?: string      // model that generated this message (assistant only)
  reasoning?: string  // chain-of-thought from reasoning models, if any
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
  pdf?: string | null
  pdf_error?: string | null  // human-readable reason if PDF rendering failed
}

export interface ModelInfo {
  id: string
  name: string
  description: string
  vision: boolean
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
