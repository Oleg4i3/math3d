import { t } from 'fork/i18n'
// fork: clone an object, clone a folder, delete a folder together with its contents.
// Every operation is one batched action, so one Ctrl+Z (or the Undo button) reverts it completely.
import React from 'react'
import { batchActions } from 'redux-batched-actions'
import { message } from 'antd'
import idGenerator from 'constants/idGenerator'
import { createMathObject, deleteMathObject } from 'containers/MathObjects/actions'
import { setSliderValue } from 'containers/MathObjects/MathSymbols/VariableSlider/actions'
import { setActiveObject } from 'containers/MathObjects/services/activeObject/actions'
import { undo } from 'fork/undo'
import { latexToPlain } from 'fork/autoName'

const FOLDER = 'FOLDER'
const KINDS = ['mathGraphics', 'mathSymbols', 'folders']

function find(state, id) {
  for (const kind of KINDS) {
    if (state[kind] && state[kind][id]) return { kind, settings: state[kind][id] }
  }
  return null
}

const copy = (o) => JSON.parse(JSON.stringify(o))

// f\left(x,y\right) -> f ; V_{iso} -> V_{iso}
function splitName(name) {
  const s = String(name || '')
  const cut = s.search(/\\left\(|\(/)
  return cut >= 0 ? [s.slice(0, cut), s.slice(cut)] : [s, '']
}

function takenNames(state) {
  const taken = new Set()
  Object.keys(state.mathSymbols || {}).forEach((id) => {
    const nm = state.mathSymbols[id].name
    if (nm) taken.add(latexToPlain(splitName(nm)[0]))
  })
  return taken
}

// a clone of a variable / function / slider / switch must not redefine the original, so its name gets a suffix
export function uniqueName(name, taken) {
  const [base, tail] = splitName(name)
  if (!base) return name
  const m = base.match(/^(.*)_\{([^{}]*)\}$/)
  const make = (k) => {
    if (!m) return `${base}_{${k + 1}}`
    return /^\d+$/.test(m[2]) ? `${m[1]}_{${Number(m[2]) + k}}` : `${m[1]}_{${m[2]}${k + 1}}`
  }
  for (let k = 1; k < 1000; k++) {
    const cand = make(k)
    if (!taken.has(latexToPlain(cand))) {
      taken.add(latexToPlain(cand))
      return cand + tail
    }
  }
  return name
}

function cloneSettings(found, taken) {
  const settings = copy(found.settings)
  if (found.kind === 'mathSymbols' && settings.name) {
    settings.name = uniqueName(settings.name, taken)
  }
  if (settings.isAnimating) settings.isAnimating = false
  return settings
}

function creationActions(state, id, parentId, position, taken, newId) {
  const found = find(state, id)
  const settings = cloneSettings(found, taken)
  const acts = [createMathObject(newId, settings.type, parentId, position, settings)]
  if (settings.type === 'VARIABLE_SLIDER' && state.sliderValues[id] !== undefined) {
    acts.push(setSliderValue(newId, state.sliderValues[id]))
  }
  return acts
}

function parentOf(tree, id) {
  return Object.keys(tree).find((k) => Array.isArray(tree[k]) && tree[k].indexOf(id) >= 0)
}

export const cloneObject = (id) => (dispatch, getState) => {
  const state = getState()
  const found = find(state, id)
  if (!found || found.kind === 'folders') return
  const parentId = parentOf(state.sortableTree, id)
  if (!parentId) return
  const newId = idGenerator.next()
  const position = state.sortableTree[parentId].indexOf(id) + 1
  const acts = creationActions(state, id, parentId, position, takenNames(state), newId)
  dispatch(batchActions(acts, 'CLONE_OBJECT'))
  dispatch(setActiveObject(newId))
}

export const cloneFolder = (id) => (dispatch, getState) => {
  const state = getState()
  const folder = state.folders[id]
  if (!folder) return
  const { root } = state.sortableTree
  const newFolderId = idGenerator.next()
  const settings = copy(folder)
  settings.description = `${folder.description || 'Folder'} (copy)`
  settings.isCollapsed = false
  const taken = takenNames(state)
  const acts = [createMathObject(newFolderId, FOLDER, 'root', root.indexOf(id) + 1, settings)]
  state.sortableTree[id].forEach((childId, i) => {
    acts.push(...creationActions(state, childId, newFolderId, i, taken, idGenerator.next()))
  })
  dispatch(batchActions(acts, 'CLONE_FOLDER'))
  dispatch(setActiveObject(newFolderId))
}

export const deleteFolderWithContents = (id) => (dispatch, getState) => {
  const state = getState()
  const kids = state.sortableTree[id] || []
  const acts = []
  for (let i = kids.length - 1; i >= 0; i--) {
    const found = find(state, kids[i])
    if (found) acts.push(deleteMathObject(kids[i], found.settings.type, id, i))
  }
  acts.push(deleteMathObject(id, FOLDER, 'root', state.sortableTree.root.indexOf(id)))
  dispatch(setActiveObject(null))
  dispatch(batchActions(acts, 'DELETE_FOLDER'))
  const hide = message.info(
    <span>
      Folder deleted.{' '}
      <a onClick={() => { undo(); hide() }}>{t('Undo')}</a> (Ctrl+Z)
    </span>,
    7
  )
}
