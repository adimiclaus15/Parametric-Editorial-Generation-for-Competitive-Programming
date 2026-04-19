import client from './client'
import type {
  EditorialFull,
  EditorialSummary,
  FileAttachment,
  ModelInfo,
  Parameters,
  TemplateInfo,
} from '../types/api'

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
