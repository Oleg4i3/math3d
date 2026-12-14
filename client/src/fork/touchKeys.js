import { t } from 'fork/i18n'
// fork: helpers for editing formulas
// 1) Android keyboards usually report Backspace as an "unidentified" key, which MathQuill ignores,
//    and MathQuill selects only with a mouse. On touch screens a key bar is shown above the keyboard.
// 2) A click on the 3D scene leaves the formula, so that a wide one folds back.
import { setActiveObject } from 'containers/MathObjects/services/activeObject/actions'

const fieldOf = (el) => el && el.closest && el.closest('.mq-editable-field')
const api = (el) => el && window.MathQuill.getInterface(2)(el)
let field = null
let clip = ''

const selection = () => (field && field.querySelector('textarea') || {}).value || ''
const copy = () => {
  clip = selection() || api(field).latex()
  if (navigator.clipboard) navigator.clipboard.writeText(clip).catch(() => {})
}
const KEYS = [
  ['◀', (mq) => mq.keystroke('Left')],
  ['▶', (mq) => mq.keystroke('Right')],
  ['⇤', (mq) => mq.keystroke('Home')],
  ['⇥', (mq) => mq.keystroke('End')],
  ['Sel ◀', (mq) => mq.keystroke('Shift-Left')],
  ['Sel ▶', (mq) => mq.keystroke('Shift-Right')],
  ['All', (mq) => mq.select()],
  ['⌫', (mq) => mq.keystroke('Backspace')],
  ['Copy', copy],
  ['Cut', (mq) => { if (selection()) { copy(); mq.keystroke('Backspace') } }],
  ['Paste', (mq) => {
    const put = (text) => mq.write(text || clip)
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(put, () => put(clip))
    }
    else put(clip)
  }]
]

const bar = document.createElement('div')
bar.id = 'm3d-keys'
KEYS.forEach(([label, run]) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = t(label)
  // keep the focus (and the keyboard) in the formula
  b.addEventListener('pointerdown', (e) => e.preventDefault())
  b.addEventListener('mousedown', (e) => e.preventDefault())
  b.addEventListener('click', () => { if (field) run(api(field)) })
  bar.appendChild(b)
})

// the on-screen keyboard covers the bottom of the page: follow the visible area
const place = () => {
  const v = window.visualViewport
  const bottom = v ? v.offsetTop + v.height : window.innerHeight
  bar.style.top = `${bottom - bar.offsetHeight}px`
}

const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches
if (touch) {
  document.addEventListener('focusin', (e) => {
    const f = fieldOf(e.target)
    if (!f) return
    field = f
    if (!bar.parentNode) document.body.appendChild(bar)
    bar.style.display = 'flex'
    place()
  })
  document.addEventListener('focusout', () => setTimeout(() => {
    if (!fieldOf(document.activeElement)) bar.style.display = 'none'
  }, 100))
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', place)
    window.visualViewport.addEventListener('scroll', place)
  }
}

// some keyboards announce a deletion only here
document.addEventListener('beforeinput', (e) => {
  const f = fieldOf(e.target)
  if (f && e.inputType === 'deleteContentBackward') {
    e.preventDefault()
    api(f).keystroke('Backspace')
  }
}, true)

document.addEventListener('pointerdown', (e) => {
  const t = e.target
  if (!(t.tagName === 'CANVAS' || t.classList.contains('m3d-cover'))) return
  if (fieldOf(document.activeElement) || document.activeElement.tagName === 'TEXTAREA') {
    document.activeElement.blur()
  }
  const store = window.__m3dStore
  if (store && store.getState().activeObject) store.dispatch(setActiveObject(null))
}, true)

// show a formula from its beginning again after leaving it
document.addEventListener('focusout', (e) => {
  const f = fieldOf(e.target)
  if (!f) return
  setTimeout(() => {
    const root = f.querySelector('.mq-root-block')
    if (root && !f.contains(document.activeElement)) root.scrollLeft = 0
  }, 200)
})
