import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useUndoStack } from './useUndoStack'

afterEach(() => vi.useRealTimers())

describe('useUndoStack (6-second undo window)', () => {
  it('note is null with an empty stack', () => {
    const { result } = renderHook(() => useUndoStack())
    expect(result.current.note).toBeNull()
  })

  it('push names the latest delete; a stack counts the rest', () => {
    const { result } = renderHook(() => useUndoStack())
    act(() =>
      result.current.setUndos((u) => [
        ...u,
        { label: '已删除 A', restore: () => {} },
      ]),
    )
    expect(result.current.note).toBe('已删除 A')
    act(() =>
      result.current.setUndos((u) => [
        ...u,
        { label: '已清空 2 条', restore: () => {} },
      ]),
    )
    expect(result.current.note).toBe('已清空 2 条（共 2 项，将全部撤销）')
  })

  it('the window expires after 6 seconds and clears the note', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useUndoStack())
    act(() =>
      result.current.setUndos((u) => [
        ...u,
        { label: '已删除 A', restore: () => {} },
      ]),
    )
    act(() => vi.advanceTimersByTime(5999))
    expect(result.current.note).toBe('已删除 A')
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.note).toBeNull()
  })

  it('undoAll restores every entry in order and clears', () => {
    vi.useFakeTimers()
    const order: number[] = []
    const { result } = renderHook(() => useUndoStack())
    act(() =>
      result.current.setUndos([
        { label: '一', restore: () => order.push(1) },
        { label: '二', restore: () => order.push(2) },
      ]),
    )
    act(() => result.current.undoAll())
    expect(order).toEqual([1, 2])
    expect(result.current.note).toBeNull()
  })
})
