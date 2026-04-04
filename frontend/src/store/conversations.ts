import { create } from 'zustand'
import type { EditorialFull, FileAttachment, Message, ModelInfo, Parameters } from '../types/api'

export interface ConversationState {
  conversationId: string | null
  editorial: EditorialFull | null
  files: FileAttachment[]
  parameters: Parameters
  isLoading: boolean
}

const DEFAULT_PARAMS: Parameters = {
  length: 'medium',
  language: 'English',
  model: '',
}

interface ConversationsStore {
  conversation: ConversationState
  models: ModelInfo[]
  setModels: (models: ModelInfo[]) => void
  update: (patch: Partial<ConversationState>) => void
  reset: () => void
  appendErrorMessage: (text: string) => void
}

function defaultConversation(model = ''): ConversationState {
  return {
    conversationId: null,
    editorial: null,
    files: [],
    parameters: { ...DEFAULT_PARAMS, model },
    isLoading: false,
  }
}

export const useConversationsStore = create<ConversationsStore>((set) => ({
  conversation: defaultConversation(),
  models: [],

  setModels: (models) => {
    const defaultModel = models[0]?.id ?? ''
    set((s) => ({
      models,
      conversation: s.conversation.parameters.model
        ? s.conversation
        : { ...s.conversation, parameters: { ...s.conversation.parameters, model: defaultModel } },
    }))
  },

  update: (patch) =>
    set((s) => ({ conversation: { ...s.conversation, ...patch } })),

  reset: () =>
    set((s) => ({ conversation: defaultConversation(s.models[0]?.id ?? '') })),

  appendErrorMessage: (text) =>
    set((s) => {
      const errorMsg: Message = {
        role: 'assistant',
        content: text,
        timestamp: new Date().toISOString(),
        generated: true,
        error: true,
      }
      const editorial = s.conversation.editorial
        ? { ...s.conversation.editorial, messages: [...s.conversation.editorial.messages, errorMsg] }
        : { conversation_id: '', created_at: '', updated_at: '', files: [], parameters: s.conversation.parameters, messages: [errorMsg], latest_editorial: '' }
      return { conversation: { ...s.conversation, editorial } }
    }),
}))
