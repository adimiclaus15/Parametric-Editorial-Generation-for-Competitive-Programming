import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { NonIdealState, Spinner } from '@blueprintjs/core'

interface Props {
  markdown: string
  loading: boolean
}

export function MarkdownPanel({ markdown, loading }: Props) {
  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        padding: '24px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: 14,
        lineHeight: 1.7,
        color: '#f5f8fa',
      }}
    >
      {loading && !markdown && (
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}>
          <Spinner />
        </div>
      )}
      {!loading && !markdown && (
        <NonIdealState
          icon="document"
          title="No editorial yet"
          description="Generate an editorial to see it rendered here."
        />
      )}
      {markdown && (
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            h1: ({ children }) => <h1 style={{ borderBottom: '1px solid #394b59', paddingBottom: 8, marginTop: 0 }}>{children}</h1>,
            h2: ({ children }) => <h2 style={{ borderBottom: '1px solid #394b59', paddingBottom: 6 }}>{children}</h2>,
            code: ({ children, className }) => {
              const isBlock = className?.startsWith('language-')
              return isBlock ? (
                <pre style={{ background: '#161d27', padding: 16, borderRadius: 6, overflowX: 'auto', fontSize: 13 }}>
                  <code>{children}</code>
                </pre>
              ) : (
                <code style={{ background: '#161d27', padding: '2px 6px', borderRadius: 3, fontSize: 12 }}>{children}</code>
              )
            },
            blockquote: ({ children }) => (
              <blockquote style={{ borderLeft: '3px solid #394b59', margin: '16px 0', paddingLeft: 16, color: '#abb3bf' }}>
                {children}
              </blockquote>
            ),
          }}
        >
          {markdown}
        </ReactMarkdown>
      )}
    </div>
  )
}
