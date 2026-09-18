import { useNavigate } from '@tanstack/react-router'
import { Rail, TopBar } from '@apace/ds'

// App glue between the typed TanStack router and the router-decoupled DS chrome:
// paths arrive as plain strings from the DS and are asserted back into route keys here
export function AppTopBar({ path }: { path: string }) {
  const navigate = useNavigate()
  return (
    <TopBar path={path} onNavigate={(to) => void navigate({ to: to as '/' })} />
  )
}

export function AppRail({ lit = 0 }: { lit?: number }) {
  const navigate = useNavigate()
  return <Rail lit={lit} onHome={() => void navigate({ to: '/' })} />
}
