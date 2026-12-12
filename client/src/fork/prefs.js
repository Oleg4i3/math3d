// fork: general (UI-level) settings, kept in localStorage, not part of the scene
import { useState, useEffect } from 'react'

const KEY = 'm3d-prefs'
const defaults = {
  showComputed: false, // show "=value" under variables
  fillExamples: true, // new objects get example expressions
  hideStartExample: false // true = start with the empty scene instead of the cheese example
}
let prefs = { ...defaults }
try {
  Object.assign(prefs, JSON.parse(window.localStorage.getItem(KEY) || '{}'))
} catch (e) {}
const subs = new Set()

export const getPref = (k) => prefs[k]
export function setPref(k, v) {
  prefs = { ...prefs, [k]: v }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch (e) {}
  subs.forEach((f) => f())
}
export function usePrefs() {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    subs.add(f)
    return () => subs.delete(f)
  }, [])
  return prefs
}
