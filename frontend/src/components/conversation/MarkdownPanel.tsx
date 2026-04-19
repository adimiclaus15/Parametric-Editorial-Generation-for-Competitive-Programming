import { useEffect, useState } from 'react'
import { Callout, NonIdealState, Spinner } from '@blueprintjs/core'

interface Props {
  pdf: string | null | undefined
  pdfError: string | null | undefined
  loading: boolean
}

export function MarkdownPanel({ pdf, pdfError, loading }: Props) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!pdf) {
      setBlobUrl(null)
      return
    }
    const bytes = atob(pdf)
    const arr = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
    const blob = new Blob([arr], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    setBlobUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [pdf])

  if (loading && !pdf) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Spinner />
      </div>
    )
  }

  if (!blobUrl) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', padding: 24, flexDirection: 'column', gap: 16 }}>
        {pdfError ? (
          <Callout intent="danger" title="PDF rendering failed" style={{ maxWidth: 600, width: '100%' }}>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: 0 }}>{pdfError}</pre>
          </Callout>
        ) : (
          <NonIdealState
            icon="document"
            title="No editorial yet"
            description="Generate an editorial to see it rendered here."
          />
        )}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {pdfError && (
        <Callout intent="warning" title="PDF re-render failed" style={{ margin: 8, flexShrink: 0 }}>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, margin: 0 }}>{pdfError}</pre>
        </Callout>
      )}
      <iframe
        src={`${blobUrl}#toolbar=0&navpanes=0&pagemode=none`}
        style={{ flex: 1, border: 'none', minHeight: 0 }}
        title="Editorial PDF"
      />
    </div>
  )
}
