// fork: slider animation that bypasses Redux/React.
// While a slider is animating, its value lives here. Every frame we re-evaluate
// only what depends on it and write the results straight into the MathBox
// components. The store gets the value back on pause/save.
import { parser } from 'constants/parsing'
import { evalScope, getChildMap, getEvalOrder } from 'utils/mathParsing/mathscope'
import { setSliderValue } from 'containers/MathObjects/MathSymbols/VariableSlider/actions'
import live from './liveRegistry'
import { evalTransform, hasTransform, transformDependencies } from 'fork/folderTransform'

const BASE_DURATION = 4 // seconds for min -> max at speed 1
const UI_PERIOD = 500 // ms between slider thumb/value updates
const MAX_DT = 0.1 // s; avoids jumps after the tab was hidden

const running = new Map() // id -> { value, storeValue, dir (+1/-1), hold (s left), restart }
const listeners = new Map() // id -> callback(value | null)
let store = null
let graphicTypes = null
let plan = null
let frameRequest = null
let lastTime = 0
let lastUiTime = 0
let applying = false

const safeEval = (expr, scope) => {
  try { return parser.parse(expr).eval(scope) }
  catch (err) { return undefined }
}

const notify = (id, value) => {
  const listener = listeners.get(id)
  if (listener) { listener(value) }
}

function buildPlan(state) {
  const { mathSymbols, mathGraphics, sliderValues } = state

  // same index base as the main scope: x_{k}, M_{i,j} are compiled to sub_(..., _ib, ...)
  const symbols = { _ib: `_ib=${(state.metadata && state.metadata.indexBase) || 0}` }
  const seen = new Set()
  const animated = [] // [id, name]
  Object.keys(mathSymbols).forEach(id => {
    const { name: lhs, value, type } = mathSymbols[id]
    let expr = `${lhs}=${value}`
    if (running.has(id)) {
      expr = `${lhs}=0` // placeholder, overwritten every frame
    }
    else if (value === null && type === 'VARIABLE_SLIDER') {
      expr = `${lhs}=${sliderValues[id]}`
    }
    // x_k=[...] declares the array x (same rule as the main scope)
    expr = expr.replace(/^([a-zA-Z]+)_(\{[a-zA-Z]\}|[a-zA-Z])(?==\s*(\\left\[|\[|\\matrix))/, '$1')
    let name
    try { name = parser.parse(expr).name }
    catch (err) { return }
    if (seen.has(name)) {
      delete symbols[name] // duplicate names are undefined, as in the main scope
      return
    }
    seen.add(name)
    symbols[name] = expr
    if (running.has(id)) { animated.push( [id, name] ) }
  } )

  const { scope: baseScope } = evalScope(parser, symbols)
  const childMap = getChildMap(symbols, parser)
  const dirty = new Set(animated.map(( [, name] ) => name))
  const queue = [...dirty]
  while (queue.length > 0) {
    for (const child of childMap[queue.pop()] ) {
      if (!dirty.has(child)) {
        dirty.add(child)
        queue.push(child)
      }
    }
  }
  const animatedNames = new Set(animated.map(( [, name] ) => name))
  const order = getEvalOrder(symbols, childMap).evalOrder
    .filter(name => dirty.has(name) && !animatedNames.has(name))
    .map(name => [name, parser.parse(symbols[name] )] )

  const graphics = []
  Object.keys(state.folders).forEach(id => {
    const folder = state.folders[id]
    if (hasTransform(folder) && transformDependencies(folder).some(dep => dirty.has(dep))) {
      graphics.push( [id, [['matrix', { eval: scope => evalTransform(folder, scope) }]]] )
    }
  } )
  Object.keys(mathGraphics).forEach(id => {
    const settings = mathGraphics[id]
    const props = []
    graphicTypes[settings.type].computedProps.forEach(prop => {
      let parsed
      try { parsed = parser.parse(settings[prop] ) }
      catch (err) { return }
      if ( [...parsed.dependencies].some(dep => dirty.has(dep))) {
        props.push( [prop, parsed] )
      }
    } )
    if (props.length > 0) { graphics.push( [id, props] ) }
  } )

  return {
    folders: state.folders, mathSymbols, mathGraphics, sliderValues, baseScope, animated, order, graphics }
}

function getPlan() {
  const state = store.getState()
  if (!plan
    || plan.mathSymbols !== state.mathSymbols
    || plan.mathGraphics !== state.mathGraphics
    || plan.sliderValues !== state.sliderValues
    || plan.folders !== state.folders
  ) {
    plan = buildPlan(state)
  }
  return plan
}

function evalFrameScope( { baseScope, animated, order } ) {
  const scope = { ...baseScope }
  animated.forEach(( [id, name] ) => { scope[name] = running.get(id).value } )
  order.forEach(( [name, parsed] ) => {
    try {
      const value = parsed.eval(scope)
      const missing = typeof value === 'function'
        && [...parsed.dependencies].some(dep => scope[dep] === undefined)
      if (missing) { delete scope[name] }
      else { scope[name] = value }
    }
    catch (err) { delete scope[name] }
  } )
  return scope
}

// Writes the current frame into MathBox
function apply() {
  if (applying || running.size === 0) { return }
  applying = true
  try {
    const current = getPlan()
    const scope = evalFrameScope(current)
    current.graphics.forEach(( [id, props] ) => {
      const component = live.components.get(id)
      if (!component) { return }
      const changes = {}
      props.forEach(( [prop, parsed] ) => {
        // on error keep the previous value; the error is reported on pause
        try { changes[prop] = parsed.eval(scope) }
        catch (err) { }
      } )
      if (typeof changes.opacity === 'number') {
        changes.zOrder = (1 - changes.opacity)*100 // same rule as MathBoxScene
      }
      component.applyLive(changes)
    } )
  }
  finally {
    applying = false
  }
}

function advance(dt) {
  const { mathSymbols } = store.getState()
  const scope = evalFrameScope(getPlan())
  running.forEach((item, id) => {
    const symbol = mathSymbols[id]
    const min = safeEval(symbol.min, scope)
    const max = safeEval(symbol.max, scope)
    if (!(max > min)) { return }
    const duration = BASE_DURATION/(symbol.speedMultiplier || 1)
    // fork: pause at the ends of the run (s) and back-and-forth mode
    const delay = Math.max(0, Number(symbol.endDelay) || 0)
    const pingPong = !!symbol.pingPong
    // fork: with a step, a continuous phase runs underneath and the value snaps to the step grid
    const step = symbol.step ? safeEval(symbol.step, scope) : 0
    if (item.hold > 0) { // standing at the end of the run
      item.hold -= dt
      if (item.hold <= 0) {
        item.hold = 0
        if (item.restart) {
          item.restart = false
          item.value = item.phase = min
          if (step > 0) { item.snapped = item.value }
        }
      }
      return
    }
    const dir = item.dir || 1
    const from = item.value === item.snapped ? item.phase : item.value
    const next = from + dir*(max - min)*dt/duration
    if (step > 0) {
      const end = min + (Math.floor((max - min)/step + 1e-9) + 1)*step // max gets its own time slot
      const last = end - step/2 // inside the slot of the last value
      if (pingPong) {
        if (next >= end) { item.phase = last; item.dir = -1; item.hold = delay }
        else if (next <= min) { item.phase = min; item.dir = 1; item.hold = delay }
        else { item.phase = next }
      }
      else if (next < end && next >= min) { item.phase = next }
      else if (delay > 0) { item.phase = last; item.restart = true; item.hold = delay }
      else { item.phase = min }
      item.value = item.snapped = +(min + Math.floor((item.phase - min)/step + 1e-9)*step).toFixed(10)
    }
    else if (pingPong) {
      if (next >= max) { item.value = max; item.dir = -1; item.hold = delay }
      else if (next <= min) { item.value = min; item.dir = 1; item.hold = delay }
      else { item.value = next }
    }
    else if (next < max && next >= min) { item.value = next }
    else if (delay > 0) { item.value = max; item.restart = true; item.hold = delay }
    else { item.value = min }
  } )
}

function frame(time) {
  const { mathSymbols } = store.getState()
  running.forEach((item, id) => {
    if (!mathSymbols[id] || !mathSymbols[id].isAnimating) { remove(id) }
  } )
  if (running.size === 0) {
    frameRequest = null
    return
  }
  frameRequest = window.requestAnimationFrame(frame)

  const dt = Math.min(MAX_DT, Math.max(0, (time - lastTime)/1000))
  lastTime = time
  advance(dt)
  apply()

  if (time - lastUiTime >= UI_PERIOD) {
    lastUiTime = time
    running.forEach((item, id) => notify(id, item.value))
  }
}

function remove(id) {
  running.delete(id)
  plan = null
  notify(id, null)
  if (running.size === 0) {
    live.animating = false
    if (live.loopManager) { live.loopManager.enterSlowMode() }
  }
}

// Store changed by something else (slider drag, edit, file load)
function onStoreChange() {
  if (running.size === 0) { return }
  const { sliderValues, mathSymbols } = store.getState()
  running.forEach((item, id) => {
    if (mathSymbols[id] && sliderValues[id] !== item.storeValue) {
      item.hold = 0 // moved by hand: no pause, no jump back
      item.restart = false
      item.value = item.storeValue = sliderValues[id]
      notify(id, item.value)
    }
  } )
  // React may just have written stale values into MathBox; overwrite them
  if ( [...running.keys()].every(id => mathSymbols[id] )) { apply() }
}

function flush(id) {
  const item = running.get(id)
  if (!item || !store.getState().mathSymbols[id] ) { return }
  item.storeValue = item.value
  store.dispatch(setSliderValue(id, item.value))
}

const animationEngine = {

  // Call after the first React render, so that we subscribe after react-redux
  init(reduxStore, mathGraphicTypes) {
    store = reduxStore
    graphicTypes = mathGraphicTypes
    store.subscribe(onStoreChange)
  },

  start(id) {
    if (!store) { // mounted during the very first render, before init()
      setTimeout(() => this.start(id))
      return
    }
    const value = store.getState().sliderValues[id]
    running.set(id, { value, storeValue: value, dir: 1, hold: 0, restart: false } )
    plan = null
    live.animating = true
    if (live.loopManager) { live.loopManager.exitSlowMode() }
    if (frameRequest === null) {
      lastTime = performance.now()
      frameRequest = window.requestAnimationFrame(frame)
    }
  },

  stop(id) {
    const item = running.get(id)
    if (!item) { return }
    const { sliderValues, mathSymbols } = store.getState()
    const { value } = item
    // skip the write if the scene was replaced under our feet
    const keep = mathSymbols[id] && sliderValues[id] === item.storeValue
    remove(id)
    if (keep) { store.dispatch(setSliderValue(id, value)) }
  },

  isRunning(id) {
    return running.has(id)
  },

  flush,

  flushAll() {
    running.forEach((item, id) => flush(id))
  },

  subscribe(id, listener) {
    listeners.set(id, listener)
    return () => { listeners.delete(id) }
  }

}

export default animationEngine
