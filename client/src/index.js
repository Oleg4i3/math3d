import 'fork/words' // the dictionary must be complete before modules use it
import React from 'react'
import store from './store'
import { render } from 'react-dom'
import { Provider } from 'react-redux'
import './index.css'
import App from './App'
import { unregister } from './registerServiceWorker'
import { hasMeaningfulChangeOccured } from './services/lastSavedState/index'

import MathScopeProvider from './containers/MathScopeContext'
import { scopeEvaluator, parser } from './constants/parsing'

import theme from './constants/theme'
import animationEngine from './services/animationEngine'
import { MathGraphics } from './containers/MathObjects'
import { ThemeProvider } from 'styled-components'

import { HashRouter } from 'react-router-dom'


// User confirmation for unload
window.addEventListener('beforeunload', event => {
  const newState = store.getState()
  const oldState = newState.lastSavedState
  const shouldWarn = hasMeaningfulChangeOccured(newState, oldState)
  if (shouldWarn) {
    event.preventDefault()
    event.returnValue = ''
  }
})

const target = document.querySelector('#root')

render(
  <Provider store={store}>
    <MathScopeProvider scopeEvaluator={scopeEvaluator} parser={parser}>
      <ThemeProvider theme={theme}>
        <HashRouter>
          <App />
        </HashRouter>
      </ThemeProvider>
    </MathScopeProvider>
  </Provider>,
  target
)

animationEngine.init(store, MathGraphics)

unregister()
