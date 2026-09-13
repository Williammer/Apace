import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from '@tanstack/react-router'
import { Home } from './routes/Home'
import { Train } from './routes/Train'
import { Manage } from './routes/Manage'
import { Library } from './routes/Library'
import { Reader } from './routes/Reader'

const rootRoute = createRootRoute({ component: () => <Outlet /> })
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Home,
})
const trainRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/train',
  validateSearch: (
    s: Record<string, unknown>,
  ): { book?: string; cont?: boolean } => ({
    book: typeof s.book === 'string' ? s.book : undefined,
    cont: s.cont === true || s.cont === '1' ? true : undefined,
  }),
  component: Train,
})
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
