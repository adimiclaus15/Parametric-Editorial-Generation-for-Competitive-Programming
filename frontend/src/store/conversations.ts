import { create } from 'zustand'
import type { EditorialFull, FileAttachment, Message, ModelInfo, Parameters, TemplateInfo } from '../types/api'

export interface ConversationState {
  conversationId: string | null
  editorial: EditorialFull | null
  files: FileAttachment[]
  parameters: Parameters
  isLoading: boolean
  isStreaming: boolean  // true while LLM is streaming — inflight content lives in DOM refs, not here
}

const LAST_MODEL_KEY = 'editoriallm_last_model'

const DEFAULT_PARAMS: Parameters = {
  length: 'medium',
  language: 'English',
  model: '',
}

interface ConversationsStore {
  conversation: ConversationState
  models: ModelInfo[]
  templates: TemplateInfo[]
  setModels: (models: ModelInfo[]) => void
  setTemplates: (templates: TemplateInfo[]) => void
  update: (patch: Partial<ConversationState>) => void
  reset: () => void
  appendMessage: (msg: Omit<Message, 'timestamp'>) => void
  appendErrorMessage: (text: string) => void
}

function defaultConversation(model = ''): ConversationState {
  return {
    conversationId: null,
    editorial: null,
    files: [],
    parameters: { ...DEFAULT_PARAMS, model },
    isLoading: false,
    isStreaming: false,
  }
}

export const useConversationsStore = create<ConversationsStore>((set) => ({
  conversation: defaultConversation(localStorage.getItem(LAST_MODEL_KEY) ?? ''),
  models: [],
  templates: [],

  setTemplates: (templates) => set({ templates }),

  setModels: (models) => {
    const saved = localStorage.getItem(LAST_MODEL_KEY)
    const validSaved = saved && models.some((m) => m.id === saved) ? saved : null
    const defaultModel = validSaved ?? models[0]?.id ?? ''
    set((s) => ({
      models,
      conversation: s.conversation.parameters.model
        ? s.conversation
        : { ...s.conversation, parameters: { ...s.conversation.parameters, model: defaultModel } },
    }))
  },

  update: (patch) =>
    set((s) => {
      if (patch.parameters?.model) {
        localStorage.setItem(LAST_MODEL_KEY, patch.parameters.model)
      }
      return { conversation: { ...s.conversation, ...patch } }
    }),

  reset: () =>
    set((s) => {
      const saved = localStorage.getItem(LAST_MODEL_KEY)
      const model = (saved && s.models.some((m) => m.id === saved)) ? saved : s.models[0]?.id ?? ''
      return { conversation: defaultConversation(model) }
    }),

  appendMessage: (msg) =>
    set((s) => {
      const full: Message = { ...msg, timestamp: new Date().toISOString() }
      const editorial = s.conversation.editorial
        ? { ...s.conversation.editorial, messages: [...s.conversation.editorial.messages, full] }
        : { conversation_id: '', created_at: '', updated_at: '', files: [], parameters: s.conversation.parameters, messages: [full], latest_editorial: '' }
      return { conversation: { ...s.conversation, editorial } }
    }),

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
