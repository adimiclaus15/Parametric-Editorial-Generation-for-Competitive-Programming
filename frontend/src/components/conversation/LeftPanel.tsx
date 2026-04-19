import { useState, useEffect, useRef } from 'react'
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
  SegmentedControl,
  Tag,
  TextArea,
} from '@blueprintjs/core'
import { ParametersForm } from '../shared/ParametersForm'
import type { ConversationState } from '../../store/conversations'
import type { FileAttachment, ModelInfo, TemplateInfo } from '../../types/api'

interface Props {
  conversation: ConversationState
  models: ModelInfo[]
  templates: TemplateInfo[]
  onUpdate: (patch: Partial<ConversationState>) => void
  onGenerate: () => void
}

const FILE_TYPES = ['C++', 'Python', 'Java', 'Go', 'Rust', 'other']

const PREDEFINED_TAGS: { group: string; tags: string[] }[] = [
  { group: 'Paradigm',       tags: ['Dynamic Programming', 'Greedy', 'Brute Force', 'Backtracking', 'Divide and Conquer', 'Constructive'] },
  { group: 'Graph',          tags: ['BFS', 'DFS', 'Dijkstra', 'Bellman-Ford', 'Floyd-Warshall', 'Topological Sort', 'Minimum Spanning Tree', 'Strongly Connected Components', 'Bipartite Matching', 'Flow'] },
  { group: 'Data Structures',tags: ['Segment Tree', 'Fenwick Tree', 'Union-Find', 'Trie', 'Sparse Table', 'Monotonic Stack', 'Monotonic Queue', 'Heap', 'Linked List'] },
  { group: 'Tree',           tags: ['Tree DP', 'LCA', 'Heavy-Light Decomposition', 'Centroid Decomposition', 'Euler Tour'] },
  { group: 'Math',           tags: ['Number Theory', 'Combinatorics', 'Modular Arithmetic', 'Matrix Exponentiation', 'FFT/NTT', 'Geometry', 'Game Theory', 'Probability'] },
  { group: 'String',         tags: ['KMP', 'Z-Algorithm', 'Suffix Array', 'Suffix Automaton', 'Aho-Corasick', 'Hashing'] },
  { group: 'Technique',      tags: ['Two Pointers', 'Sliding Window', 'Binary Search', 'Bitmask', 'Meet in the Middle', 'Interactive', 'Ad Hoc'] },
]

interface DraftFile {
  type: string
  description: string
  content: string
}

const EMPTY_DRAFT: DraftFile = { type: 'C++', description: '', content: '' }

export function LeftPanel({ conversation, models, templates, onUpdate, onGenerate }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [statementDialogOpen, setStatementDialogOpen] = useState(false)
  const [confirmNewOpen, setConfirmNewOpen] = useState(false)
  const [tagsDialogOpen, setTagsDialogOpen] = useState(false)
  const [tagsDraft, setTagsDraft] = useState<Set<string>>(new Set())
  const [customTagInput, setCustomTagInput] = useState('')
  const [statementMode, setStatementMode] = useState<'text' | 'pdf'>('text')
  const [statementDraft, setStatementDraft] = useState('')
  const [pdfDraft, setPdfDraft] = useState<{ name: string; base64: string } | null>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)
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

  const hasPdfStatement = statementFile?.encoding === 'base64' && statementFile?.mime_type === 'application/pdf'
  const visibleModels = hasPdfStatement ? models.filter((m) => m.vision) : models

  // Auto-switch to first vision model when a PDF statement is added
  useEffect(() => {
    if (!hasPdfStatement) return
    const currentIsVision = models.find((m) => m.id === conversation.parameters.model)?.vision ?? false
    if (!currentIsVision) {
      const firstVision = models.find((m) => m.vision)
      if (firstVision) onUpdate({ parameters: { ...conversation.parameters, model: firstVision.id } })
    }
  }, [hasPdfStatement]) // eslint-disable-line react-hooks/exhaustive-deps

  const openStatementDialog = () => {
    setEditingIndex(statementIndex >= 0 ? statementIndex : null)
    if (statementFile?.encoding === 'base64') {
      setStatementMode('pdf')
      setPdfDraft({ name: statementFile.description, base64: statementFile.content })
      setStatementDraft('')
    } else {
      setStatementMode('text')
      setStatementDraft(statementFile?.content ?? '')
      setPdfDraft(null)
    }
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
    let file: FileAttachment
    if (statementMode === 'pdf') {
      if (!pdfDraft) return
      file = { type: 'statement', description: pdfDraft.name, content: pdfDraft.base64, encoding: 'base64', mime_type: 'application/pdf' }
    } else {
      if (!statementDraft.trim()) return
      file = { type: 'statement', description: 'Problem statement', content: statementDraft, encoding: 'text' }
    }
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
    if (hasConversation) {
      setConfirmNewOpen(true)
    } else {
      onGenerate()
    }
  }

  const confirmNew = () => {
    setConfirmNewOpen(false)
    onGenerate()
  }

  return (
    <>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>

        {/* Parameters */}
        <ParametersForm
          parameters={conversation.parameters}
          models={visibleModels}
          templates={templates}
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
            ? statementFile.encoding === 'base64'
              ? `Update statement (PDF: ${statementFile.description})`
              : `Update statement (${statementFile.content.length} chars)`
            : 'Add statement'}
        </Button>

        <Divider style={{ margin: '4px 0 12px' }} />

        {/* Tags section */}
        <H5 style={{ margin: '0 0 8px' }}>Solution tags</H5>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
          {(conversation.parameters.tags ?? []).map((tag) => (
            <Tag
              key={tag}
              minimal
              intent={Intent.PRIMARY}
              onRemove={disabled ? undefined : () => {
                const next = (conversation.parameters.tags ?? []).filter((t) => t !== tag)
                onUpdate({ parameters: { ...conversation.parameters, tags: next } })
              }}
              style={{ fontSize: 11 }}
            >
              {tag}
            </Tag>
          ))}
        </div>
        <Button
          icon="tag"
          small
          onClick={() => {
            setTagsDraft(new Set(conversation.parameters.tags ?? []))
            setCustomTagInput('')
            setTagsDialogOpen(true)
          }}
          disabled={disabled}
          style={{ marginBottom: 12 }}
        >
          {(conversation.parameters.tags ?? []).length > 0 ? 'Edit tags' : 'Add tags'}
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
        <Button intent={Intent.PRIMARY} onClick={handleGenerate} loading={disabled} fill large>
          {hasConversation ? 'New Editorial' : 'Generate Editorial'}
        </Button>
      </div>

      {/* Statement dialog */}
      <Dialog
        isOpen={statementDialogOpen}
        onClose={() => setStatementDialogOpen(false)}
        title={statementFile ? 'Update problem statement' : 'Add problem statement'}
        style={{ width: 580 }}
      >
        <DialogBody>
          <div style={{ marginBottom: 12 }}>
            <SegmentedControl
              options={[{ label: 'Text', value: 'text' }, { label: 'PDF (multimodal)', value: 'pdf' }]}
              value={statementMode}
              onValueChange={(v) => setStatementMode(v as 'text' | 'pdf')}
            />
          </div>
          {statementMode === 'text' ? (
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
          ) : (
            <FormGroup label="PDF file" style={{ margin: 0 }}>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    const dataUrl = reader.result as string
                    const base64 = dataUrl.split(',')[1]
                    setPdfDraft({ name: f.name, base64 })
                  }
                  reader.readAsDataURL(f)
                }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Button icon="document" onClick={() => pdfInputRef.current?.click()}>
                  {pdfDraft ? 'Change PDF' : 'Choose PDF'}
                </Button>
                {pdfDraft && <span style={{ fontSize: 13, color: '#5c7080' }}>{pdfDraft.name}</span>}
              </div>
              <p style={{ fontSize: 12, color: '#5c7080', marginTop: 8, marginBottom: 0 }}>
                Only sent to vision-capable models. Pages are rendered as images.
              </p>
            </FormGroup>
          )}
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setStatementDialogOpen(false)}>Cancel</Button>
              <Button
                intent={Intent.PRIMARY}
                onClick={confirmAddStatement}
                disabled={statementMode === 'text' ? !statementDraft.trim() : !pdfDraft}
              >
                {statementFile ? 'Update statement' : 'Add statement'}
              </Button>
            </>
          }
        />
      </Dialog>

      {/* Tags dialog */}
      <Dialog
        isOpen={tagsDialogOpen}
        onClose={() => setTagsDialogOpen(false)}
        title="Solution tags"
        style={{ width: 560 }}
      >
        <DialogBody style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          {PREDEFINED_TAGS.map(({ group, tags }) => (
            <div key={group} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#5c7080', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {group}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {tags.map((tag) => (
                  <div
                    key={tag}
                    onClick={() => {
                      const next = new Set(tagsDraft)
                      next.has(tag) ? next.delete(tag) : next.add(tag)
                      setTagsDraft(next)
                    }}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 12,
                      fontSize: 12,
                      cursor: 'pointer',
                      userSelect: 'none',
                      background: tagsDraft.has(tag) ? 'var(--bubble-user-bg)' : 'var(--bp-surface-background-color-default-rest)',
                      color: tagsDraft.has(tag) ? '#fff' : 'inherit',
                      border: '1px solid',
                      borderColor: tagsDraft.has(tag) ? 'var(--bubble-user-bg)' : 'var(--bp-surface-border-color-default)',
                      transition: 'all 0.1s',
                    }}
                  >
                    {tag}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <Divider style={{ margin: '8px 0' }} />
          <div style={{ fontSize: 11, fontWeight: 600, color: '#5c7080', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Custom tag
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <InputGroup
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customTagInput.trim()) {
                  setTagsDraft(new Set([...tagsDraft, customTagInput.trim()]))
                  setCustomTagInput('')
                }
              }}
              placeholder="Type a tag and press Enter"
              fill
              small
            />
            <Button
              small
              intent={Intent.PRIMARY}
              disabled={!customTagInput.trim()}
              onClick={() => {
                setTagsDraft(new Set([...tagsDraft, customTagInput.trim()]))
                setCustomTagInput('')
              }}
            >
              Add
            </Button>
          </div>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setTagsDialogOpen(false)}>Cancel</Button>
              <Button
                intent={Intent.PRIMARY}
                onClick={() => {
                  onUpdate({ parameters: { ...conversation.parameters, tags: [...tagsDraft] } })
                  setTagsDialogOpen(false)
                }}
              >
                Apply
              </Button>
            </>
          }
        />
      </Dialog>

      {/* Confirm new editorial dialog */}
      <Dialog
        isOpen={confirmNewOpen}
        onClose={() => setConfirmNewOpen(false)}
        title="Start new editorial?"
        style={{ width: 400 }}
      >
        <DialogBody>
          <p style={{ margin: 0 }}>
            This will discard the current conversation and editorial. Are you sure?
          </p>
        </DialogBody>
        <DialogFooter
          actions={
            <>
              <Button onClick={() => setConfirmNewOpen(false)}>Cancel</Button>
              <Button intent={Intent.DANGER} onClick={confirmNew}>Discard and generate</Button>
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
