import { t } from 'fork/i18n'
// fork: a big scene blocks the page while it is built, so it is loaded in portions (a few objects at a time);
// between the portions the browser repaints and the percentage is shown.
import { loadDehydratedState } from 'store/actions'
import { setLastSavedState } from 'services/lastSavedState/actions'

// let the browser paint what has been set so far (rAF runs before the paint, the timeout after it)
export const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))

// ids of all objects (not folders) in the order they appear in the tree
export const leafIds = (tree) => tree.root.flatMap((folder) => tree[folder] || [])

// the scene with only the listed objects; objects outside the tree (camera, axes) are always kept
export function partialScene(full, keep, order) {
  const inTree = new Set(order)
  const wanted = (id) => keep.has(id) || !inTree.has(id)
  const pick = (obj) => Object.fromEntries(Object.entries(obj).filter(([id]) => wanted(id)))
  const tree = { ...full.sortableTree }
  Object.keys(tree).forEach((k) => { if (k !== 'root') tree[k] = tree[k].filter(wanted) })
  return { ...full, sortableTree: tree, mathGraphics: pick(full.mathGraphics), mathSymbols: pick(full.mathSymbols) }
}

// ---- a small floating indicator (plain DOM, it must not depend on the React tree being rebuilt)
let badge = null
function showBadge(pct) {
  if (!badge) {
    badge = document.createElement('div')
    badge.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:3000;' +
      'background:#fff;border:1px solid #d9d9d9;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.2);' +
      'padding:8px 16px;font-size:14px;min-width:220px;text-align:center'
    badge.innerHTML = '<div class="m3d-lt"></div><div style="margin-top:6px;height:4px;background:#f0f0f0;border-radius:2px">' +
      '<div class="m3d-lb" style="height:4px;background:#1890ff;border-radius:2px;width:0"></div></div>'
    document.body.appendChild(badge)
  }
  badge.querySelector('.m3d-lt').textContent = `${t('Loading the scene…')} ${pct}%`
  badge.querySelector('.m3d-lb').style.width = `${pct}%`
}
function hideBadge() {
  if (badge && badge.parentNode) badge.parentNode.removeChild(badge)
  badge = null
}

const MAX_STEPS = 30

// Loads `state` (a dehydrated scene) into the store in portions. onProgress(percent) is called after each portion.
// Without `quiet` a floating indicator appears when the loading takes longer than a moment.
export async function loadProgressively(state, { onProgress, quiet = false } = {}) {
  const store = window.__m3dStore
  const tree = state && state.sortableTree
  const done = () => { store.dispatch(setLastSavedState()) }
  if (!store || !tree || !tree.root) {
    if (store) { store.dispatch(loadDehydratedState(state)); done() }
    return
  }
  const symbols = state.mathSymbols || {}
  const all = leafIds(tree)
  // variables and sliders first: the graphics that use them are then evaluated once
  const order = all.filter((id) => symbols[id]).concat(all.filter((id) => !symbols[id]))
  const heavy = order.filter((id) => !symbols[id]).length
  if (heavy < 2) { // nothing worth splitting
    store.dispatch(loadDehydratedState(state)); done(); return
  }
  const nSym = order.length - heavy
  const first = nSym + 1 // all variables and the first graphic
  const rest = order.length - first
  const chunk = Math.max(1, Math.ceil(rest / (MAX_STEPS - 1)))
  const steps = 1 + Math.ceil(rest / chunk)
  const started = Date.now()
  let shown = false
  try {
    for (let k = 0; k < steps; k++) {
      const upTo = k === steps - 1 ? order.length : first + k * chunk
      store.dispatch(loadDehydratedState(partialScene(state, new Set(order.slice(0, upTo)), all)))
      const pct = Math.round(((k + 1) / steps) * 100)
      if (onProgress) onProgress(pct)
      if (!quiet && (shown || Date.now() - started > 300)) { shown = true; showBadge(pct) }
      await paint()
    }
  } finally {
    hideBadge()
  }
  done()
}
