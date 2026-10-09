// Three throwaway training-desk designs on /?variant=A|B|C; no database mutations.
import { useNavigate } from '@tanstack/react-router'
import { DesignPrototype } from '@apace/ds'
import type { Book, SessionRec } from '../db/schema'

export function HomePrototype({
  variant,
  books,
  sessions,
}: {
  variant: 'A' | 'B' | 'C'
  books: Book[]
  sessions: SessionRec[]
}) {
  const navigate = useNavigate()
  return (
    <DesignPrototype
      variant={variant}
      books={books}
      sessionCount={sessions.length}
      onVariant={(next) =>
        void navigate({ to: '/', search: { variant: next }, replace: true })
      }
      onExit={() => void navigate({ to: '/', search: {}, replace: true })}
    />
  )
}
