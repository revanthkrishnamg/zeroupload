import { useEffect, useState } from 'react'

// Object URLs are local browser references that must be revoked when replaced.
export function useObjectUrl(blob: Blob) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const value = URL.createObjectURL(blob)
    setUrl(value)
    return () => URL.revokeObjectURL(value)
  }, [blob])
  return url
}
