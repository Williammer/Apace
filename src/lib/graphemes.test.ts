import { describe, expect, it } from 'vitest'
import { graphemes } from './graphemes'

describe('graphemes', () => {
  it('keeps emoji / ZWJ families and combining marks whole (code-point spread would fragment them)', () => {
    expect(graphemes('👨‍👩‍👧‍👦')).toEqual(['👨‍👩‍👧‍👦'])
    expect(graphemes('é')).toEqual(['é']) // e + combining acute
  })

  it('splits plain CJK and latin text per character', () => {
    expect(graphemes('速读')).toEqual(['速', '读'])
    expect(graphemes('ab')).toEqual(['a', 'b'])
    expect(graphemes('a👨‍👩‍👧‍👦b')).toEqual(['a', '👨‍👩‍👧‍👦', 'b'])
  })
})
