import { useState, useEffect } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  Divider,
  FormGroup,
  H5,
  HTMLSelect,
  InputGroup,
  Intent,
  Tag,
  TextArea,
} from '@blueprintjs/core'
import { ParametersForm } from '../shared/ParametersForm'
import type { ConversationState } from '../../store/conversations'
import type { FileAttachment, ModelInfo } from '../../types/api'

interface Props {
  conversation: ConversationState
  models: ModelInfo[]
  onUpdate: (patch: Partial<ConversationState>) => void
  onGenerate: () => void
  onRegenerate: () => void
}

const FILE_TYPES = ['C++', 'Python', 'Java', 'Go', 'Rust', 'other']

interface DraftFile {
  type: string
  description: string
  content: string
}

const EMPTY_DRAFT: DraftFile = { type: 'C++', description: '', content: '' }

export function LeftPanel({ conversation, models, onUpdate, onGenerate, onRegenerate }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [statementDialogOpen, setStatementDialogOpen] = useState(false)
  const [regenerateDialogOpen, setRegenerateDialogOpen] = useState(false)
  const [statementDraft, setStatementDraft] = useState('')
  const [draft, setDraft] = useState<DraftFile>(EMPTY_DRAFT)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [guidelines, setGuidelines] = useState(conversation.parameters.message ?? '')

  // When a conversation is loaded from the API (e.g. URL restore), sync guidelines
  useEffect(() => {
    setGuidelines(conversation.parameters.message ?? '')
  }, [conversation.conversationId])

  const hasConversation = conversation.conversationId !== null
  const disabled = conversation.isLoading

  const statementFile = conversation.files.find((f) => f.type === 'statement') ?? null
  const statementIndex = conversation.files.findIndex((f) => f.type === 'statement')
  const sourceFiles = conversation.files.filter((f) => f.type !== 'statement')

  const openStatementDialog = () => {
    setStatementDraft(statementFile?.content ?? '')
    setEditingIndex(statementIndex >= 0 ? statementIndex : null)
    setStatementDialogOpen(true)
  }

  const openDialog = () => {
    setDraft(EMPTY_DRAFT)
    setEditingIndex(null)
    setDialogOpen(true)
  }

  const openEditSourceDialog = (file: FileAttachment) => {
    const idx = conversation.files.indexOf(file)
    setDraft({ type: file.type, description: file.description, content: file.content })
    setEditingIndex(idx)
    setDialogOpen(true)
  }

  const confirmAddStatement = () => {
    if (!statementDraft.trim()) return
    const file: FileAttachment = { type: 'statement', description: 'Problem statement', content: statementDraft }
    if (editingIndex !== null && editingIndex >= 0) {
      const files = [...conversation.files]
      files[editingIndex] = file
      onUpdate({ files })
    } else {
      onUpdate({ files: [...conversation.files, file] })
    }
    setStatementDialogOpen(false)
  }

  const confirmAddFile = () => {
    if (!draft.content.trim()) return
    const file: FileAttachment = {
      type: draft.type,
      description: draft.description.trim(),
      content: draft.content,
    }
    if (editingIndex !== null) {
      const files = [...conversation.files]
      files[editingIndex] = file
      onUpdate({ files })
    } else {
      onUpdate({ files: [...conversation.files, file] })
    }
    setDialogOpen(false)
  }

  const removeFile = (index: number) => {
    onUpdate({ files: conversation.files.filter((_, i) => i !== index) })
  }

  const handleGenerate = () => {
    onUpdate({ parameters: { ...conversation.parameters, message: guidelines.trim() || undefined } })
    onGenerate()
  }

  const handleRegenerate = () => {
    onUpdate({ parameters: { ...conversation.parameters, message: guidelines.trim() || undefined } })
    setRegenerateDialogOpen(true)
  }

  const confirmRegenerate = (replace: boolean) => {
    setRegenerateDialogOpen(false)
    if (replace) {
      onRegenerate()
    } else {
      onGenerate()
    }
  }

  return (
    <>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>

        {/* Parameters */}
        <ParametersForm
          parameters={conversation.parameters}
          models={models}
          onChange={(p) => onUpdate({ parameters: p })}
          disabled={disabled}
        />

        <Divider style={{ margin: '12px 0' }} />

        {/* Statement section */}
        <H5 style={{ margin: '0 0 8px' }}>Problem statement</H5>
        <Button
          icon={statementFile ? 'edit' : 'document'}
          intent={statementFile ? Intent.NONE : Intent.PRIMARY}
          onClick={openStatementDialog}
          disabled={disabled}
          fill
          style={{ marginBottom: 12 }}
        >
          {statementFile
            ? `Update statement (${statementFile.content.length} chars)`
            : 'Add statement'}
        </Button>

        <Divider style={{ margin: '4px 0 12px' }} />

        {/* Source files section */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <H5 style={{ margin: 0 }}>Source files</H5>
          <Button small icon="plus" onClick={openDialog} disabled={disabled}>
            Add file
          </Button>
        </div>

        {sourceFiles.length === 0 && (
          <p style={{ fontSize: 12, color: '#5c7080', marginBottom: 8 }}>
            No source files yet.
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
          {sourceFiles.map((f) => (
            <div
              key={conversation.files.indexOf(f)}
              onClick={() => !disabled && openEditSourceDialog(f)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 6,
                background: 'var(--bp-surface-background-color-default-rest)',
                borderRadius: 4,
                padding: '6px 8px',
                cursor: disabled ? 'default' : 'pointer',
              }}
              title="Click to edit"
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 2 }}>
                  <Tag minimal style={{ fontSize: 10, flexShrink: 0 }}>{f.type}</Tag>
                  <span style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {f.description || '(no description)'}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: '#5c7080' }}>{f.content.length} chars</span>
              </div>
              <Button
                minimal small icon="trash" intent={Intent.DANGER}
                onClick={(e) => { e.stopPropagation(); removeFile(conversation.files.indexOf(f)) }}
                disabled={disabled}
              />
            </div>
          ))}
        </div>

        <Divider style={{ margin: '4px 0 12px' }} />

        {/* Editorial guidelines */}
        <H5 style={{ marginBottom: 6 }}>Editorial guidelines</H5>
        <TextArea
          value={guidelines}
          onChange={(e) => setGuidelines(e.target.value)}
          placeholder="Additional instructions (focus on key observations, mention complexity, ...)"
          fill
          rows={4}
          style={{ marginBottom: 16, resize: 'vertical', fontSize: 13 }}
          disabled={disabled}
        />

        {/* Action button */}
        {!hasConversation ? (
          <Button intent={Intent.PRIMARY} onClick={handleGenerate} loading={disabled} fill large>
            Generate Editorial
          </Button>
        ) : (
          <Button intent={Intent.WARNING} onClick={handleRegenerate} loading={disabled} fill large>
            Regenerate Editorial
          </Button>
        )}
      </div>

      {/* Statement dialog */}
      <Dialog
        isOpen={statementDialogOpen}
        onClose={() => setStatementDialogOpen(false)}
        title={statementFile ? 'Update problem statement' : 'Add problem statement'}
        style={{ width: 580 }}
      >
        <DialogBody>
          <FormGroup label="Statement" style={{ margin: 0 }}>
            <TextArea
              value={statementDraft}
              onChange={(e) => setStatementDraft(e.target.value)}
              placeholder="Paste the problem statement here..."
              fill
              rows={18}
              style={{ fontSize: 13, resize: 'vertical' }}
              autoFocus
            />
          </FormGroup>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setStatementDialogOpen(false)}>Cancel</Button>
              <Button intent={Intent.PRIMARY} onClick={confirmAddStatement} disabled={!statementDraft.trim()}>
                {statementFile ? 'Update statement' : 'Add statement'}
              </Button>
            </>
          }
        />
      </Dialog>

      {/* Regenerate confirmation dialog */}
      <Dialog
        isOpen={regenerateDialogOpen}
        onClose={() => setRegenerateDialogOpen(false)}
        title="Regenerate editorial"
        style={{ width: 420 }}
      >
        <DialogBody>
          <p style={{ margin: 0 }}>
            Do you want to replace the existing editorial in this conversation, or start a brand new conversation?
          </p>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setRegenerateDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => confirmRegenerate(false)}>New conversation</Button>
              <Button intent={Intent.WARNING} onClick={() => confirmRegenerate(true)}>Replace existing</Button>
            </>
          }
        />
      </Dialog>

      {/* Source file dialog */}
      <Dialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editingIndex !== null ? 'Edit source file' : 'Add source file'}
        style={{ width: 540 }}
      >
        <DialogBody>
          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <FormGroup label="Type" style={{ flex: '0 0 120px', margin: 0 }}>
              <HTMLSelect
                value={draft.type}
                onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))}
                fill
              >
                {FILE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </HTMLSelect>
            </FormGroup>
            <FormGroup label="Description" style={{ flex: 1, margin: 0 }}>
              <InputGroup
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                placeholder="e.g. AC solution, brute force..."
                autoFocus
              />
            </FormGroup>
          </div>
          <FormGroup label="Content" style={{ margin: 0 }}>
            <TextArea
              value={draft.content}
              onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
              placeholder="Paste the file content here..."
              fill
              rows={14}
              style={{ fontFamily: 'monospace', fontSize: 12, resize: 'vertical' }}
            />
          </FormGroup>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button intent={Intent.PRIMARY} onClick={confirmAddFile} disabled={!draft.content.trim()}>
                {editingIndex !== null ? 'Save file' : 'Add file'}
              </Button>
            </>
          }
        />
      </Dialog>
    </>
  )
}
