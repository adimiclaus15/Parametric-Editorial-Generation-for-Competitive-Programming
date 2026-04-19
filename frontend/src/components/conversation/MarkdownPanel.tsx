import { useEffect, useState } from 'react'
import { NonIdealState, Spinner } from '@blueprintjs/core'

interface Props {
  pdf: string | null | undefined
  loading: boolean
}

export function MarkdownPanel({ pdf, loading }: Props) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  // Convert base64 to blob URL so Firefox's PDF.js viewer respects fragment parameters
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
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <NonIdealState
          icon="document"
          title="No editorial yet"
          description="Generate an editorial to see it rendered here."
        />
      </div>
    )
  }

  return (
    <iframe
      src={`${blobUrl}#toolbar=0&navpanes=0&pagemode=none`}
      style={{ width: '100%', height: '100%', border: 'none' }}
      title="Editorial PDF"
    />
  )
}
