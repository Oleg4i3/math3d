import cloneDeep from 'clone-deep'
import { combineReducers } from 'redux'
import drawers from 'containers/Drawer/reducer'
import tabs from 'containers/ControlledTabs/reducer'
import sortableTree from 'containers/SortableTree/reducer'
import sliderValues from 'containers/MathObjects/MathSymbols/VariableSlider/reducer'
import activeObject from 'containers/MathObjects/services/activeObject/reducer'
import metadata from 'services/metadata/reducer'
import {
  folders,
  mathGraphics,
  mathSymbols
} from 'containers/MathObjects/reducer'
import { LOAD_STATE } from './actions'
import { UNDO_RESTORE } from 'fork/undo'
import lastSavedState from 'services/lastSavedState/reducer'

import {
  parseErrors,
  evalErrors,
  renderErrors
} from 'services/errors/reducer'

const combinedReducer = combineReducers( {
  metadata,
  drawers,
  tabs,
  sortableTree,
  folders,
  mathGraphics,
  mathSymbols,
  parseErrors,
  evalErrors,
  renderErrors,
  sliderValues,
  activeObject,
  lastSavedState
} )

export default function rootReducer(state, action) {
  if (action.type === LOAD_STATE) {
    const { lastSavedState: previousLastSavedState, ...oldState } = state
    const newState = { ...oldState, ...action.payload.state }
    const lastSavedState = cloneDeep(newState)
    return { ...newState, lastSavedState }
  }
  if (action.type === UNDO_RESTORE) {
    const prev = action.payload.state
    const ids = Object.keys(prev.mathSymbols).concat(Object.keys(prev.mathGraphics))
    const holders = (old) => {
      const res = {}
      ids.forEach(id => { res[id] = old[id] || {} })
      return res
    }
    return {
      ...state,
      sortableTree: prev.sortableTree,
      folders: prev.folders,
      mathSymbols: prev.mathSymbols,
      mathGraphics: prev.mathGraphics,
      sliderValues: { ...prev.sliderValues, ...state.sliderValues },
      parseErrors: holders(state.parseErrors),
      evalErrors: holders(state.evalErrors),
      renderErrors: holders(state.renderErrors),
      activeObject: null
    }
  }
  return combinedReducer(state, action)
}
