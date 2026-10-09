import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
} from '@tanstack/react-router'
import { Button } from '@apace/ds'
import { Home } from './routes/Home'
import { Train } from './routes/Train'
import { Manage } from './routes/Manage'
import { Library } from './routes/Library'
import { Reader } from './routes/Reader'

// Styled 404 (was the router's bare "Not Found" text at the top-left corner)
function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="vc-root">
      <div className="vc-h">页面不存在</div>
      <div className="vc-card">
        <h2>这里没有内容</h2>
        <div className="sub">链接可能已过期，或地址有误。</div>
        <Button variant="primary" onClick={() => void navigate({ to: '/' })}>
          回到训练台
        </Button>
      </div>
    </div>
  )
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: NotFound,
})

function prototypeVariant(value: unknown): 'A' | 'B' | 'C' | undefined {
  switch (value) {
    case 'A':
    case 'B':
    case 'C':
      return value
    default:
      return undefined
  }
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (
    s: Record<string, unknown>,
  ): { variant?: 'A' | 'B' | 'C' } => ({
    variant: import.meta.env.DEV ? prototypeVariant(s.variant) : undefined,
  }),
  component: Home,
})
const trainRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/train',
  // from/to: paragraph-indexed training range preselected by the calling surface
  // (the Reader's range popover); the config page still lets the user adjust it
  validateSearch: (
    s: Record<string, unknown>,
  ): { book?: string; cont?: boolean; from?: number; to?: number } => ({
    book: typeof s.book === 'string' ? s.book : undefined,
    cont: s.cont === true || s.cont === '1' ? true : undefined,
    ...searchPara(s.from),
    ...searchPara(s.to, 'to'),
  }),
  component: Train,
})

// URL params arrive as strings: accept both, reject non-integers/negatives
function searchPara(v: unknown, key = 'from'): { from?: number; to?: number } {
  const n = typeof v === 'string' || typeof v === 'number' ? Number(v) : NaN
  return Number.isInteger(n) && n >= 0 ? { [key]: n } : {}
}
const manageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/manage',
  component: Manage,
})
const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/library',
  component: Library,
})
const readRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/read',
  validateSearch: (s: Record<string, unknown>): { book?: string } => ({
    book: typeof s.book === 'string' ? s.book : undefined,
  }),
  component: Reader,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  trainRoute,
  manageRoute,
  libraryRoute,
  readRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
