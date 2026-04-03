import { create } from 'zustand'
import type { EditorialFull, FileAttachment, ModelInfo, Parameters } from '../types/api'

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
}))
