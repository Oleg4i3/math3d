import { loadDehydratedState } from 'store/actions'
// import React from 'react' // used by why-did-you-update
import { createStore, applyMiddleware, compose } from 'redux'
import rootReducer from './reducer'
import thunk from 'redux-thunk'
import { enableBatching } from 'redux-batched-actions'
import initialState from './initialState'
import { rehydrate } from './hydration'
import { installUndo } from 'fork/undo'
import 'fork/touchKeys'
import { restored } from 'fork/i18n'

const enhancers = []
const middleware = [thunk]

if (process.env.NODE_ENV === 'development') {
  const devToolsExtension = window.__REDUX_DEVTOOLS_EXTENSION__

  if (typeof devToolsExtension === 'function') {
    enhancers.push(devToolsExtension())
  }

  // const { whyDidYouUpdate } = require('why-did-you-update')
  // whyDidYouUpdate(React) // logs potentially unnecessary re-renders

}

const composedEnhancers = compose(
  applyMiddleware(...middleware),
  ...enhancers
)

const store = createStore(
  enableBatching(rootReducer),
  rehydrate(initialState), // fork: the demo is loaded only on request
  composedEnhancers
)

installUndo(store)
window.__m3dStore = store
// fork: the scene carried over a language switch
if (restored) store.dispatch(loadDehydratedState(JSON.parse(restored)))

export default store
