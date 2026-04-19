import { FormGroup, HTMLSelect } from '@blueprintjs/core'
import type { Parameters, TemplateInfo } from '../../types/api'
import type { ModelInfo } from '../../types/api'

interface Props {
  parameters: Parameters
  models: ModelInfo[]
  templates: TemplateInfo[]
  onChange: (p: Parameters) => void
  disabled?: boolean
  modelLocked?: boolean
}

const LENGTH_OPTIONS = [
  { label: 'Short', value: 'short' },
  { label: 'Medium', value: 'medium' },
  { label: 'Long', value: 'long' },
]

const LANGUAGE_OPTIONS = ['English', 'Romanian']

export function ParametersForm({ parameters, models, templates, onChange, disabled, modelLocked }: Props) {
  const set = (patch: Partial<Parameters>) => onChange({ ...parameters, ...patch })

  return (
    <>
      <FormGroup label="Model" style={{ marginBottom: 12 }}>
        <HTMLSelect
          value={parameters.model}
          onChange={(e) => set({ model: e.target.value })}
          disabled={disabled || modelLocked}
          title={modelLocked ? 'Start a new conversation to change the model' : undefined}
          fill
        >
          {models.map((m) => (
            <option key={m.id} value={m.id} title={m.description}>
              {m.name}
            </option>
          ))}
        </HTMLSelect>
      </FormGroup>

      <FormGroup label="Length" style={{ marginBottom: 12 }}>
        <HTMLSelect
          value={parameters.length}
          onChange={(e) => set({ length: e.target.value as Parameters['length'] })}
          disabled={disabled}
          fill
        >
          {LENGTH_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </HTMLSelect>
      </FormGroup>

      <FormGroup label="Language" style={{ marginBottom: 12 }}>
        <HTMLSelect
          value={parameters.language}
          onChange={(e) => set({ language: e.target.value })}
          disabled={disabled}
          fill
        >
          {LANGUAGE_OPTIONS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </HTMLSelect>
      </FormGroup>

      {templates.length > 0 && (
        <FormGroup label="Template" style={{ marginBottom: 12 }}>
          <HTMLSelect
            value={parameters.template ?? ''}
            onChange={(e) => set({ template: e.target.value || undefined })}
            disabled={disabled}
            fill
          >
            <option value="">None</option>
            {templates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </HTMLSelect>
        </FormGroup>
      )}
    </>
  )
}
