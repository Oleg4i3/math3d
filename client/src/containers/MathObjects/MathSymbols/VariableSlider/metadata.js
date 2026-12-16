export const VARIABLE_SLIDER = 'VARIABLE_SLIDER'
export const defaultValue = 0 // slider value, used by slider reducer
export const defaultSettings = {
  type: VARIABLE_SLIDER,
  name: 'T',
  value: null, // used as valueText ... consider renaming this key
  min: '-5',
  max: '5',
  // fork: empty title = the name is shown (see fork/autoName.js)
  description: '',
  isAnimating: false,
  speedMultiplier: 1,
  pingPong: false, // fork: run back and forth instead of jumping from max to min
  endDelay: 0, // fork: pause at the end of the run, s
  step: ''
}
