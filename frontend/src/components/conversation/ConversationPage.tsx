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
  generateNewEditorialStream,
  sendMessageStream,
  getEditorial,
} from '../../api/editorials'

export function ConversationPage() {
  const token = useAuthStore((s) => s.token!)
  const { conversation, models, templates, update, reset, appendMessage, appendErrorMessage } = useConversationsStore()
  const initialLoadDone = useRef(false)
  const inflightReasoningRef = useRef<HTMLDivElement>(null)
  const inflightContentRef = useRef<HTMLDivElement>(null)

  const setLoading = (v: boolean) => update({ isLoading: v })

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

  const errMsg = (e: unknown) =>
    axios.isAxiosError(e) && e.response?.data?.detail
      ? e.response.data.detail
      : e instanceof Error ? e.message : 'Unknown error'

  // Buffers chunks and flushes to DOM once per animation frame — zero React re-renders during streaming.
  const makeStreamBuffer = () => {
    const buf = { reasoning: '', content: '' }
    let rafId: number | null = null
    let contentStarted = false

    const flush = () => {
      rafId = null
      if (buf.reasoning && inflightReasoningRef.current) {
        inflightReasoningRef.current.textContent = (inflightReasoningRef.current.textContent ?? '') + buf.reasoning
        buf.reasoning = ''
      }
      if (buf.content && inflightContentRef.current) {
        if (!contentStarted) {
          contentStarted = true
          // Collapse the reasoning box once content starts arriving
          if (inflightReasoningRef.current) {
            inflightReasoningRef.current.style.display = '-webkit-box'
            inflightReasoningRef.current.style.webkitLineClamp = '4'
            inflightReasoningRef.current.style.overflow = 'hidden'
          }
        }
        inflightContentRef.current.textContent = (inflightContentRef.current.textContent ?? '') + buf.content
        buf.content = ''
      }
    }

    const push = (type: 'reasoning' | 'content', chunk: string) => {
      buf[type] += chunk
      if (rafId === null) rafId = requestAnimationFrame(flush)
    }

    const cancel = () => {
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null }
    }

    return { push, cancel }
  }

  const startStreaming = () => {
    if (inflightReasoningRef.current) inflightReasoningRef.current.textContent = ''
    if (inflightContentRef.current) inflightContentRef.current.textContent = ''
    update({ isStreaming: true })
  }

  const stopStreaming = () => {
    update({ isStreaming: false })
  }

  const handleGenerate = async () => {
    const { conversation: current } = useConversationsStore.getState()
    const { files, parameters } = current
    reset()
    update({ files, parameters })
    setLoading(true)
    startStreaming()
    const { push, cancel } = makeStreamBuffer()
    try {
      for await (const event of generateNewEditorialStream(token, files, parameters)) {
        if (event.type === 'prompt') {
          appendMessage({ role: 'user', content: event.chunk, generated: true })
        } else if (event.type === 'reasoning' || event.type === 'content') {
          push(event.type, event.chunk)
        } else if (event.type === 'done') {
          cancel()
          stopStreaming()
          update({ conversationId: event.editorial.conversation_id, editorial: event.editorial })
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      }
    } catch (e: unknown) {
      cancel()
      stopStreaming()
      const msg = errMsg(e)
      AppToaster.show({ message: `Failed to generate: ${msg}`, intent: Intent.DANGER })
      appendErrorMessage(`Failed to generate editorial: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (text: string) => {
    if (!conversation.conversationId) return
    appendMessage({ role: 'user', content: text, generated: false })
    setLoading(true)
    startStreaming()
    const { push, cancel } = makeStreamBuffer()
    try {
      for await (const event of sendMessageStream(token, conversation.conversationId, text)) {
        if (event.type === 'reasoning' || event.type === 'content') {
          push(event.type, event.chunk)
        } else if (event.type === 'done') {
          cancel()
          stopStreaming()
          update({ editorial: event.editorial })
        } else if (event.type === 'error') {
          throw new Error(event.message)
        }
      }
    } catch (e: unknown) {
      cancel()
      stopStreaming()
      const msg = errMsg(e)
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
          templates={templates}
          onUpdate={update}
          onGenerate={handleGenerate}
        />
      </Panel>

      <Separator style={separatorStyle} />

      <Panel id="chat" defaultSize={30} minSize={18}>
        <ChatPanel
          conversation={conversation}
          models={models}
          onSendMessage={handleSendMessage}
          inflightReasoningRef={inflightReasoningRef}
          inflightContentRef={inflightContentRef}
        />
      </Panel>

      <Separator style={separatorStyle} />

      <Panel id="markdown" defaultSize={45} minSize={25}>
        <MarkdownPanel
          pdf={conversation.editorial?.pdf}
          pdfError={conversation.editorial?.pdf_error}
          loading={conversation.isLoading}
        />
      </Panel>
    </Group>
  )
}
