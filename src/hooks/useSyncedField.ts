import { useEffect, useState } from 'react'

/**
 * A locally-editable copy of a value that also lives on the server.
 *
 * Realtime updates from other people are pulled in as they arrive, but never
 * while this field has focus — otherwise someone else's edit would yank the
 * text out from under whoever is mid-sentence.
 */
export function useSyncedField(remote: string, commit: (value: string) => void) {
  const [value, setValue] = useState(remote)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setValue(remote)
  }, [remote, focused])

  return {
    value,
    onChange: (e: { target: { value: string } }) => setValue(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false)
      if (value !== remote) commit(value)
    },
  }
}
