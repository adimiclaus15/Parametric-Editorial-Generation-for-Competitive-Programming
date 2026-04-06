import { useEffect, useRef } from 'react'
import axios from 'axios'
import { AppToaster } from '../../AppToaster'
import { Intent } from '@blueprintjs/core'
import { Panel, Group, Separator } from 'react-resizable-panels'
import { LeftPanel } from './LeftPanel'
import { ChatPanel } from './ChatPanel'
import { MarkdownPanel } from './MarkdownPanel'
import { useConversationsStore } from '../../store/conversations'
import { useAuthStore } from '../../store/auth'
import {
  generateNewEditorial,
  regenerateEditorial,
  sendMessage,
  getEditorial,
} from '../../api/editorials'

export function ConversationPage() {
  const token = useAuthStore((s) => s.token!)
  const { conversation, models, update, appendMessage, appendErrorMessage } = useConversationsStore()
  const initialLoadDone = useRef(false)
  const setLoading = (v: boolean) => update({ isLoading: v })

  const refreshEditorial = async (conversationId: string) => {
    const full = await getEditorial(conversationId)
    update({ editorial: full })
  }

  // On mount: if ?conversation_id= is in the URL, load that conversation
  useEffect(() => {
    if (initialLoadDone.current) return
    initialLoadDone.current = true
    const params = new URLSearchParams(window.location.search)
    const id = params.get('conversation_id')
    if (!id) return
    update({ isLoading: true, conversationId: id })
    getEditorial(id)
      .then((full) => update({ editorial: full, files: full.files, parameters: full.parameters, isLoading: false }))
      .catch(() => {
        AppToaster.show({ message: 'Failed to load conversation from URL', intent: Intent.DANGER })
        update({ isLoading: false })
        window.history.replaceState(null, '', window.location.pathname)
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep URL in sync with current conversation
  useEffect(() => {
    if (!initialLoadDone.current) return
    const params = new URLSearchParams(window.location.search)
    if (conversation.conversationId) {
      params.set('conversation_id', conversation.conversationId)
    } else {
      params.delete('conversation_id')
    }
    const newSearch = params.toString()
    const newUrl = newSearch ? `?${newSearch}` : window.location.pathname
    window.history.replaceState(null, '', newUrl)
  }, [conversation.conversationId])

  const handleGenerate = async () => {
    const userText = conversation.parameters.message?.trim() || 'Please write an editorial for this problem.'
    appendMessage({ role: 'user', content: userText, generated: true })
    setLoading(true)
    try {
      const id = await generateNewEditorial(token, conversation.files, conversation.parameters)
      update({ conversationId: id })
      await refreshEditorial(id)
    } catch (e: unknown) {
      const msg = axios.isAxiosError(e) && e.response?.data?.detail
        ? e.response.data.detail
        : e instanceof Error ? e.message : 'Unknown error'
      AppToaster.show({ message: `Failed to generate: ${msg}`, intent: Intent.DANGER })
      appendErrorMessage(`Failed to generate editorial: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  const handleRegenerate = async () => {
    if (!conversation.conversationId) return
    setLoading(true)
    try {
      await regenerateEditorial(token, conversation.conversationId, conversation.parameters)
      await refreshEditorial(conversation.conversationId)
    } catch (e: unknown) {
      const msg = axios.isAxiosError(e) && e.response?.data?.detail
        ? e.response.data.detail
        : e instanceof Error ? e.message : 'Unknown error'
      AppToaster.show({ message: `Failed to regenerate: ${msg}`, intent: Intent.DANGER })
      appendErrorMessage(`Failed to regenerate editorial: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (text: string) => {
    if (!conversation.conversationId) return
    appendMessage({ role: 'user', content: text, generated: false })
    setLoading(true)
    try {
      await sendMessage(token, conversation.conversationId, text)
      await refreshEditorial(conversation.conversationId)
    } catch (e: unknown) {
      const msg = axios.isAxiosError(e) && e.response?.data?.detail
        ? e.response.data.detail
        : e instanceof Error ? e.message : 'Unknown error'
      AppToaster.show({ message: `Failed to send: ${msg}`, intent: Intent.DANGER })
      appendErrorMessage(`Failed to send message: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  const separatorStyle: React.CSSProperties = {
    width: 4,
    background: 'var(--bp-surface-border-color-default)',
    cursor: 'col-resize',
    transition: 'background 0.15s',
    flexShrink: 0,
  }

  return (
    <Group
      orientation="horizontal"
      style={{ height: '100%' }}
      defaultLayout={{ left: 25, chat: 30, markdown: 45 }}
    >
      <Panel id="left" defaultSize={25} minSize={15}>
        <LeftPanel
          conversation={conversation}
          models={models}
          onUpdate={update}
          onGenerate={handleGenerate}
          onRegenerate={handleRegenerate}
        />
      </Panel>

      <Separator style={separatorStyle} />

      <Panel id="chat" defaultSize={30} minSize={18}>
        <ChatPanel conversation={conversation} models={models} onSendMessage={handleSendMessage} />
      </Panel>

      <Separator style={separatorStyle} />

      <Panel id="markdown" defaultSize={45} minSize={25}>
        <MarkdownPanel
          markdown={conversation.editorial?.latest_editorial ?? ''}
          loading={conversation.isLoading}
        />
      </Panel>
    </Group>
  )
}
