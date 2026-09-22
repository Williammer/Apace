import { useEffect, useState } from 'react'

// Delete safety: immediate execution + a 6-second undo window beats an interrupting
// confirmation dialog. The closure holds the only copy of the deleted data; a stack
// prevents overwrites. State engine for the UndoToast surface (same package).
export function useUndoStack() {
  const [undos, setUndos] = useState<{ label: string; restore: () => void }[]>(
    [],
  )
  useEffect(() => {
    if (!undos.length) return
    const t = setTimeout(() => setUndos([]), 6000)
    return () => clearTimeout(t)
  }, [undos])

  // null = nothing to show; the note names the latest delete and counts the rest
  const note = undos.length
    ? `${undos[undos.length - 1].label}${undos.length > 1 ? `（共 ${undos.length} 项，将全部撤销）` : ''}`
    : null
  const undoAll = () => {
    undos.forEach((x) => x.restore())
    setUndos([])
  }
  return { setUndos, note, undoAll }
}
