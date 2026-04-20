import client from './client'
import type {
  EditorialFull,
  EditorialSummary,
  FileAttachment,
  ModelInfo,
  Parameters,
  TemplateInfo,
} from '../types/api'

type StreamEvent =
  | { type: 'prompt'; chunk: string }
  | { type: 'reasoning'; chunk: string }
  | { type: 'content'; chunk: string }
  | { type: 'done'; editorial: EditorialFull }
  | { type: 'error'; message: string }

async function* _parseSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<StreamEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try { yield JSON.parse(line.slice(6)) as StreamEvent } catch {}
      }
    }
  }
}

async function* _stream(url: string, body: unknown): AsyncGenerator<StreamEvent> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    const text = await response.text()
    let detail = text
    try { detail = JSON.parse(text).detail ?? text } catch {}
    throw new Error(detail)
  }
  yield* _parseSSE(response.body!)
}

export async function verifyToken(token: string): Promise<void> {
  await client.post('/verify-token', { token })
}

export async function fetchModels(): Promise<ModelInfo[]> {
  const res = await client.get<{ status: string; models: ModelInfo[] }>('/models')
  return res.data.models
}

export async function fetchTemplates(): Promise<TemplateInfo[]> {
  const res = await client.get<{ status: string; templates: TemplateInfo[] }>('/templates')
  return res.data.templates
}

export function generateNewEditorialStream(
  token: string,
  files: FileAttachment[],
  parameters: Parameters,
): AsyncGenerator<StreamEvent> {
  return _stream('/api/generate-new-editorial-stream', { token, files, parameters })
}

export function sendMessageStream(
  token: string,
  conversation_id: string,
  message: string,
  generated = false,
): AsyncGenerator<StreamEvent> {
  return _stream('/api/send-message-stream', { token, conversation_id, message, generated })
}

export async function generateNewEditorial(
  token: string,
  files: FileAttachment[],
  parameters: Parameters,
): Promise<EditorialFull> {
  const res = await client.post<EditorialFull>('/generate-new-editorial', { token, files, parameters })
  return res.data
}

export async function regenerateEditorial(
  token: string,
  conversation_id: string,
  parameters: Parameters,
): Promise<EditorialFull> {
  const res = await client.post<EditorialFull>('/regenerate-existing-editorial', { token, conversation_id, parameters })
  return res.data
}

export async function sendMessage(
  token: string,
  conversation_id: string,
  message: string,
  generated = false,
): Promise<EditorialFull> {
  const res = await client.post<EditorialFull>('/send-message', { token, conversation_id, message, generated })
  return res.data
}

export async function getEditorial(conversation_id: string): Promise<EditorialFull> {
  const res = await client.get<EditorialFull>(`/get-editorial/${conversation_id}`)
  return res.data
}

export async function getAllEditorials(): Promise<EditorialSummary[]> {
  const res = await client.get<{ status: string; editorials: EditorialSummary[] }>('/get-all-editorials')
  return res.data.editorials
}

export async function deleteEditorial(token: string, conversation_id: string): Promise<void> {
  await client.delete(`/delete-editorial/${conversation_id}`, { params: { token } })
}
