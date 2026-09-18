import '../src/tokens.css'
import '../src/components.css'
import type { Decorator, Preview } from '@storybook/react-vite'

// Theme toolbar: the token families live on html[data-thm][data-mode] (same as the app)
const withTheme: Decorator = (Story, ctx) => {
  document.documentElement.dataset.thm = ctx.globals.fam ?? 'warm'
  document.documentElement.dataset.mode = ctx.globals.mode ?? 'light'
  document.documentElement.style.background = 'var(--paper)'
  return <Story />
}

const preview: Preview = {
  parameters: {
    layout: 'padded',
    backgrounds: { disabled: true }, // themes own the paper, not SB backgrounds
  },
  globalTypes: {
    fam: {
      toolbar: {
        title: 'Theme Family',
        items: ['warm', 'plain', 'obs', 'lab', 'room', 'lamp'].map((f) => ({
          value: f,
          title: f,
        })),
      },
    },
    mode: {
      toolbar: {
        title: 'Mode',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  decorators: [withTheme],
}

export default preview
