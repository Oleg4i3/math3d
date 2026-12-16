import { t, tScene, lang, restored } from 'fork/i18n'
// fork: the window that comes with the start example (a piece of cheese)
import React, { useState } from 'react'
import { Modal, Checkbox, Button } from 'antd'
import { setPref } from 'fork/prefs'
import { loadDehydratedState } from 'store/actions'
import { setLastSavedState } from 'services/lastSavedState/actions'

import startScene, { START_EXAMPLE_ACTIVE } from 'fork/startScene'

// let the browser paint what has been set so far (rAF runs before the paint, the timeout after it)
const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))

// ids of all objects (not folders) in the order they appear in the tree
const leafIds = (tree) => tree.root.flatMap((folder) => tree[folder] || [])

// the scene with only the listed objects; objects outside the tree (camera, axes) are always kept
function partialScene(full, keep, order) {
  const inTree = new Set(order)
  const wanted = (id) => keep.has(id) || !inTree.has(id)
  const pick = (obj) => Object.fromEntries(Object.entries(obj).filter(([id]) => wanted(id)))
  const tree = { ...full.sortableTree }
  Object.keys(tree).forEach((k) => { if (k !== 'root') tree[k] = tree[k].filter(wanted) })
  return { ...full, sortableTree: tree, mathGraphics: pick(full.mathGraphics), mathSymbols: pick(full.mathSymbols) }
}

export default function StartExampleModal() {
  const [open, setOpen] = useState(START_EXAMPLE_ACTIVE && !restored)
  const [never, setNever] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pct, setPct] = useState(0)

  const close = () => {
    if (never) setPref('hideStartExample', true)
    setOpen(false)
  }
  // Building the demo blocks the page, so it is loaded in small portions (one object at a time):
  // after each one the browser gets a chance to repaint and the button shows the percentage.
  const showDemo = async () => {
    setBusy(true)
    setPct(0)
    const store = window.__m3dStore
    if (store) {
      const full = tScene(startScene)
      const order = leafIds(full.sortableTree)
      const steps = Math.max(1, order.length - 2) // the first portion holds 3 objects: slider, matrix, first graphic
      await paint()
      for (let k = 0; k < steps; k++) {
        const upTo = k === steps - 1 ? order.length : 3 + k
        store.dispatch(loadDehydratedState(partialScene(full, new Set(order.slice(0, upTo)), order)))
        setPct(Math.round(((k + 1) / steps) * 100))
        await paint()
      }
      store.dispatch(setLastSavedState())
    }
    close()
  }

  return (
    <Modal
      visible={open}
      title={t('Show the demo model?')}
      onCancel={close}
      maskClosable={false}
      footer={[
        <Button key='empty' onClick={close}>{t('No, empty project')}</Button>,
        <Button key='ok' type='primary' loading={busy} onClick={showDemo}>
          {busy ? `${t('Loading the demo…')} ${pct}%` : t('Yes, show the demo')}
        </Button>
      ]}
    >
      <p>
        {lang === 'uk' ? t('demo-text') : <>
        The demo is a mouse inside a wedge of cheese, built from surfaces, a
        parametric curve and line segments. It all rotates because each folder is multiplied by
        the matrix <i>R</i>, which depends on the animated slider <i>a</i>. Drag to rotate, scroll to zoom, and change any formula
        or range on the left to see what happens.
      </>}
      </p>
      <p style={{ marginBottom: 12 }}>
        {lang === 'uk' ? t('demo-more') : <>
        More examples are under <b>{t('Examples')}</b> in the header; your own scenes can be saved and
        opened as JSON files.
      </>}
      </p>
      <Checkbox checked={never} onChange={(e) => setNever(e.target.checked)}>
        {t('Don’t ask again')}
      </Checkbox>
    </Modal>
  )
}
