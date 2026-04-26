import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Divider, HTMLSelect, NumericInput } from '@blueprintjs/core'
import type { Parameters, TemplateInfo } from '../../types/api'
import type { ModelInfo } from '../../types/api'

interface Props {
  parameters: Parameters
  models: ModelInfo[]
  templates: TemplateInfo[]
  onChange: (p: Parameters) => void
  disabled?: boolean
}

const LENGTH_OPTIONS = [
  { label: 'Short', value: 'short' },
  { label: 'Medium', value: 'medium' },
  { label: 'Long', value: 'long' },
]

const LANGUAGE_OPTIONS = ['English', 'Romanian']
const AUDIENCE_OPTIONS = ['Middle School', 'High-School', 'University']
const EFFORT_OPTIONS = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
]

const HELP: Record<string, string> = {
  Model: 'The LLM used to generate the editorial. Hover each option in the dropdown for a description. Vision-capable models are required when uploading a PDF statement.',
  Length: 'Controls how detailed the editorial is. Short focuses on the core insight; Long includes worked examples, complexity analysis, and edge cases.',
  Language: 'The language the editorial will be written in.',
  Temperature: 'Controls randomness. Lower values (e.g. 0.2) make output more focused and deterministic; higher values (e.g. 0.9) make it more creative and varied. Default lets the model choose.',
  Seed: 'Fix the random seed for reproducible outputs. Same seed + same prompt = same result (approximately). Default lets the model choose.',
  Effort: 'Reasoning effort for models that support chain-of-thought thinking (e.g. DeepSeek R1). Higher effort means more internal reasoning before writing — slower but better for hard problems.',
  Audience: 'Calibrates depth and assumed prerequisites. Middle School uses basic math; University assumes familiarity with proofs and advanced algorithms.',
  Template: 'A LaTeX style template to match. The model will copy its structure and formatting conventions, not its content.',
}

function InfoPopover({ label }: { label: string }) {
  const help = HELP[label]
  const ref = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  if (!help) return null

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={() => {
          const rect = ref.current!.getBoundingClientRect()
          setPos({ x: rect.right + 10, y: rect.top })
        }}
        onMouseLeave={() => setPos(null)}
        style={{ opacity: 0.45, cursor: 'help', fontSize: 11, lineHeight: 1, userSelect: 'none' }}
      >
        ⓘ
      </span>
      {pos && createPortal(
        <div style={{
          position: 'fixed',
          left: pos.x,
          top: pos.y,
          zIndex: 9999,
          background: 'var(--bp-surface-background-color-default-rest, #2f343c)',
          border: '1px solid var(--bp-surface-border-color-default, #404854)',
          borderRadius: 4,
          padding: '8px 10px',
          maxWidth: 260,
          fontSize: 12,
          lineHeight: 1.5,
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          pointerEvents: 'none',
        }}>
          {help}
        </div>,
        document.body
      )}
    </>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', padding: '6px 0', gap: 8 }}>
        <div style={{ width: 90, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 13 }}>{label}</span>
          <InfoPopover label={label} />
        </div>
        <div style={{ flex: 1, maxWidth: 'calc(100% - 98px)' }}>{children}</div>
      </div>
      <Divider style={{ margin: '4px 0' }} />
    </>
  )
}

export function ParametersForm({ parameters, models, templates, onChange, disabled }: Props) {
  const set = (patch: Partial<Parameters>) => onChange({ ...parameters, ...patch })

  return (
    <>
      <Row label="Model">
        <HTMLSelect value={parameters.model} onChange={(e) => set({ model: e.target.value })} disabled={disabled} fill>
          {models.map((m) => (
            <option key={m.id} value={m.id} title={m.description}>{m.name}</option>
          ))}
        </HTMLSelect>
      </Row>

      <Row label="Length">
        <HTMLSelect value={parameters.length} onChange={(e) => set({ length: e.target.value as Parameters['length'] })} disabled={disabled} fill>
          {LENGTH_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </HTMLSelect>
      </Row>

      <Row label="Language">
        <HTMLSelect value={parameters.language} onChange={(e) => set({ language: e.target.value })} disabled={disabled} fill>
          {LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
        </HTMLSelect>
      </Row>

      <Row label="Effort">
        <HTMLSelect value={parameters.reasoning_effort ?? ''} onChange={(e) => set({ reasoning_effort: e.target.value || undefined })} disabled={disabled} fill>
          <option value="">Default</option>
          {EFFORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </HTMLSelect>
      </Row>

      <Row label="Audience">
        <HTMLSelect value={parameters.audience ?? ''} onChange={(e) => set({ audience: e.target.value || undefined })} disabled={disabled} fill>
          <option value="">None</option>
          {AUDIENCE_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </HTMLSelect>
      </Row>

      {templates.length > 0 && (
        <Row label="Template">
          <HTMLSelect value={parameters.template ?? ''} onChange={(e) => set({ template: e.target.value || undefined })} disabled={disabled} fill>
            <option value="">None</option>
            {templates.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </HTMLSelect>
        </Row>
      )}

      <Row label="Temperature">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
          <HTMLSelect
            value={parameters.temperature !== undefined ? 'custom' : 'default'}
            onChange={(e) => set({ temperature: e.target.value === 'custom' ? 0.7 : undefined })}
            disabled={disabled}
            style={{ flex: '2', minWidth: 0 }}
            fill
          >
            <option value="default">Default</option>
            <option value="custom">Custom</option>
          </HTMLSelect>
          {parameters.temperature !== undefined && (
            <HTMLSelect
              value={parameters.temperature}
              onChange={(e) => set({ temperature: parseFloat(e.target.value) })}
              disabled={disabled}
              style={{ flex: '3', minWidth: 0 }}
              fill
            >
              {[0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].map((v) => (
                <option key={v} value={v}>{v.toFixed(1)}</option>
              ))}
            </HTMLSelect>
          )}
        </div>
      </Row>

      <Row label="Seed">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
          <HTMLSelect
            value={parameters.seed !== undefined ? 'custom' : 'default'}
            onChange={(e) => set({ seed: e.target.value === 'custom' ? 42 : undefined })}
            disabled={disabled}
            style={{ flex: '2', minWidth: 0 }}
            fill
          >
            <option value="default">Default</option>
            <option value="custom">Custom</option>
          </HTMLSelect>
          {parameters.seed !== undefined && (
            <NumericInput
              value={parameters.seed}
              onValueChange={(v) => set({ seed: Number.isFinite(v) ? Math.round(v) : 0 })}
              min={0}
              max={2147483647}
              stepSize={1}
              disabled={disabled}
              buttonPosition="none"
              style={{ flex: '3', minWidth: 0 }}
              fill
            />
          )}
        </div>
      </Row>
    </>
  )
}
