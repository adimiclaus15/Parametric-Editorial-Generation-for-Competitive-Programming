import { useEffect, useState } from 'react'

const PHRASES = [
  { text: 'Thinking...', color: '#48aff0' },
  { text: 'Optimizing...', color: '#3dcc91' },
  { text: 'Analyzing complexity...', color: '#a9d071' },
  { text: 'Implementing tractoare...', color: '#ffb366' },
  { text: 'Brute-forcing...', color: '#ff6e4a' },
  { text: 'Consulting the editorial board...', color: '#c274c2' },
  { text: 'Writing LaTeX...', color: '#ff66a1' },
  { text: 'Considering edge cases...', color: '#48aff0' },
]

const INTERVAL_MS = 1800

export function ThinkingBubble() {
  const [idx, setIdx] = useState(0)
  const [textVisible, setTextVisible] = useState(true)

  useEffect(() => {
    const timer = setInterval(() => {
      setTextVisible(false)
      setTimeout(() => {
        setIdx((i) => (i + 1) % PHRASES.length)
        setTextVisible(true)
      }, 200)
    }, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  const phrase = PHRASES[idx]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: 12 }}>
      <div
        style={{
          padding: '8px 14px',
          borderRadius: 6,
          background: '#2f343c',
          fontSize: 13,
          fontStyle: 'italic',
          minWidth: 180,
        }}
      >
        <span
          style={{
            transition: 'opacity 0.2s ease, color 0.2s ease',
            opacity: textVisible ? 1 : 0,
            color: phrase.color,
            display: 'inline-block',
          }}
        >
          {phrase.text}
        </span>
      </div>
    </div>
  )
}
