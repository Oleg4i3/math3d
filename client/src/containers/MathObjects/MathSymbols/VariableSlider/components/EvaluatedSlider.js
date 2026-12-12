// @flow
import React, { PureComponent } from 'react'
import { Slider } from 'antd'
import type { Scope, Parser } from 'utils/mathParsing'
import {
  evalData,
  handleEvalErrors
} from 'services/evalData'
import typeof { setError as SetError } from 'services/errors'

type Props = {
  parentId: string,
  value: string,
  min: string,
  max: string,
  step?: string,
  onSliderChange: (value: number) => void,
  scope: Scope,
  parser: Parser,
  ownEvalErrors: { [prop: string]: string },
  setError: SetError
}

type State = {
  min: number,
  max: number,
  value: number,
  step?: number
}

type NewErrors = {
  min?: Error,
  max?: Error,
  value?: Error,
  step?: Error
}
export default class EvaluatedSlider extends PureComponent<Props, State> {

  // Stores the last valid evaluation result
  state = {
    min: -10,
    max: -10,
    value: 0
  }

  static computedProps = ['min', 'max', 'value']

  static getDerivedStateFromProps(props: Props, state: State) {
    const { parser, parentId, scope, ownEvalErrors, setError, min, max, value, step } = props
    const needsEval: Object = { min, max, value }
    if (step != null && String(step).trim() !== '') {
      needsEval.step = step
    }
    const result = evalData(parser, needsEval, scope)
    const { evaluated } = result
    const newErrors: NewErrors = result.evalErrors
    Object.keys(evaluated).forEach(prop => {
      if (typeof evaluated[prop] !== 'number') {
        delete evaluated[prop]
        newErrors[prop] = TypeError(`'${prop}' must be a number.`)
      }
    } )

    // Validate some stuff
    const newState: Object = { ...state, ...evaluated }
    if (evaluated.step === undefined) {
      delete newState.step
    }
    else if (!(evaluated.step > 0)) {
      delete newState.step
      newErrors.step = newErrors.step || TypeError("'step' must be positive.")
    }
    if (newState.min > newState.max) {
      newErrors.min = newErrors.min || TypeError(`Range Error: 'min' (${newState.min}) cannot be greater than  'max' (${newState.max})`)
      newErrors.max = newErrors.max || TypeError(`Range Error: 'max' (${newState.max}) cannot be less than 'min' (${newState.min})`)
      delete newState.min
      delete newState.max
    }
    else if (newState.min === newState.max) {
      newErrors.min = newErrors.min || TypeError(`Range Error: 'min' (${newState.min}) cannot equal 'max' (${newState.max})`)
      newErrors.max = newErrors.max || TypeError(`Range Error: 'max' (${newState.max}) cannot equal 'min' (${newState.min})`)
      delete newState.min
      delete newState.max
    }

    handleEvalErrors(parentId, newErrors, ownEvalErrors, setError)
    return newState
  }

  constructor(props: Props) {
    super(props)
    // $FlowFixMe
    this.incrementByFraction = this.incrementByFraction.bind(this)
    // $FlowFixMe
    this.incrementByStep = this.incrementByStep.bind(this)
  }

  incrementByFraction(fraction: number) {
    const { min, max, value } = this.state
    const amount = value + (max - min) * fraction
    if (amount < max) {
      this.props.onSliderChange(amount)
    }
    else {
      this.props.onSliderChange(min)
    }
  }

  // Moves by `dir` slider steps (dir = +1 / -1), wrapping around at the ends
  incrementByStep(dir: number) {
    const { min, max, value, step: st } = this.state
    const s = st > 0 ? st : (max - min) / 100
    let a = min + Math.round((value + dir * s - min) / s) * s
    if (a > max) {
      a = dir > 0 ? min : max
    }
    if (a < min) {
      a = min
    }
    this.props.onSliderChange(+a.toFixed(10))
  }

  render() {
    const { min, max, value } = this.state
    const step = this.state.step > 0 ? this.state.step : (max - min)/100
    return (
      <div style={ { flex: 1 } }>
        <Slider
          // if min>max, onChange can enter an infinite loop
          min={min}
          max={max}
          tipFormatter={null}
          value={value}
          step={step}
          onChange={this.props.onSliderChange}
        />
      </div>
    )
  }

}
