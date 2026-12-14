import { t } from 'fork/i18n'
// fork: undo (button + Ctrl+Z). Snapshots of the scene slices of the store; typing is coalesced.
import React, { useState, useEffect } from 'react'
import { Icon } from 'antd'
import { LOAD_STATE } from 'store/actions'

export const UNDO_RESTORE = 'UNDO_RESTORE'
const SLICES = ['sortableTree', 'folders', 'mathSymbols', 'mathGraphics']
const MAX = 200
const COALESCE_MS = 700

let store = null
let past = []
let cur = null
let lastTime = 0
let restoring = false
const subs = new Set()
const notify = () => subs.forEach((f) => f())

const snap = (s) => ({
  sortableTree: s.sortableTree,
  folders: s.folders,
  mathSymbols: s.mathSymbols,
  mathGraphics: s.mathGraphics,
  sliderValues: s.sliderValues
})

function onChange() {
  if (restoring || !cur) return
  const s = store.getState()
  const changed = SLICES.some((k) => s[k] !== cur[k])
  if (!changed) {
    cur = snap(s)
    return
  }
  const now = Date.now()
  const structural = s.sortableTree !== cur.sortableTree
  if (!(!structural && past.length && now - lastTime < COALESCE_MS)) {
    past.push(cur)
    if (past.length > MAX) past.shift()
  }
  lastTime = now
  cur = snap(s)
  notify()
}

export function installUndo(theStore) {
  store = theStore
  cur = snap(store.getState())
  const origDispatch = store.dispatch
  store.dispatch = (action) => {
    const res = origDispatch(action)
    if (action && action.type === LOAD_STATE) {
      past = []
      cur = snap(store.getState())
      notify()
    }
    return res
  }
  store.subscribe(onChange)
}

export const canUndo = () => past.length > 0

export function undo() {
  if (!store || !past.length) return false
  const prev = past.pop()
  restoring = true
  try {
    store.dispatch({ type: UNDO_RESTORE, payload: { state: prev } })
  } finally {
    restoring = false
  }
  cur = snap(store.getState())
  lastTime = 0
  notify()
  return true
}

function isOtherTextField(el) {
  if (!el || !el.closest) return false
  if (el.closest('.mq-editable-field')) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable
}

document.addEventListener(
  'keydown',
  (ev) => {
    if (
      (ev.ctrlKey || ev.metaKey) &&
      !ev.shiftKey &&
      !ev.altKey &&
      (ev.code === 'KeyZ' || ev.key === 'z' || ev.key === 'Z')
    ) {
      if (isOtherTextField(ev.target)) return
      if (undo()) {
        ev.preventDefault()
        ev.stopPropagation()
      }
    }
  },
  true
)

export function UndoButton() {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    subs.add(f)
    return () => subs.delete(f)
  }, [])
  const enabled = canUndo()
  return (
    <span
      title={t('Undo (Ctrl+Z)')}
      style={{ opacity: enabled ? 1 : 0.4 }}
      onMouseDown={(ev) => {
        ev.preventDefault()
        undo()
      }}
    >
      <Icon type="undo" style={{ paddingRight: '4px' }} />
      {t('Undo')}
    </span>
  )
}
