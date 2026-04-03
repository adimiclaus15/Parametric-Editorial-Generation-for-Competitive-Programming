import client from './client'
import type {
  EditorialFull,
  EditorialSummary,
  FileAttachment,
  ModelInfo,
  Parameters,
} from '../types/api'

export async function verifyToken(token: string): Promise<void> {
  await client.post('/verify-token', { token })
}

export async function fetchModels(): Promise<ModelInfo[]> {
  const res = await client.get<{ status: string; models: ModelInfo[] }>('/models')
  return res.data.models
}

export async function generateNewEditorial(
  token: string,
  files: FileAttachment[],
  parameters: Parameters,
): Promise<string> {
  const res = await client.post<{ status: string; conversation_id: string }>(
    '/generate-new-editorial',
    { token, files, parameters },
  )
  return res.data.conversation_id
}

export async function regenerateEditorial(
  token: string,
  conversation_id: string,
  parameters: Parameters,
): Promise<string> {
  const res = await client.post<{ status: string; conversation_id: string }>(
    '/regenerate-existing-editorial',
    { token, conversation_id, parameters },
  )
  return res.data.conversation_id
}

export async function sendMessage(
  token: string,
  conversation_id: string,
  message: string,
  generated = false,
): Promise<string> {
  const res = await client.post<{ status: string; reply: string }>('/send-message', {
    token,
    conversation_id,
    message,
    generated,
  })
  return res.data.reply
}

export async function getEditorial(conversation_id: string): Promise<EditorialFull> {
  const res = await client.get<EditorialFull>(`/get-editorial/${conversation_id}`)
  return res.data
}

export async function getAllEditorials(): Promise<EditorialSummary[]> {
  const res = await client.get<{ status: string; editorials: EditorialSummary[] }>(
    '/get-all-editorials',
  )
  return res.data.editorials
}

export async function deleteEditorial(token: string, conversation_id: string): Promise<void> {
  await client.delete(`/delete-editorial/${conversation_id}`, { params: { token } })
}
