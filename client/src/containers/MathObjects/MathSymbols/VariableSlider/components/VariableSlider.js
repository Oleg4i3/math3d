// @flow
import { t } from 'fork/i18n'
import type { Scope } from 'utils/mathParsing/MathExpression'
import typeof { setError as SetError } from 'services/errors'
import React, { PureComponent } from 'react'
import MathObjectUI from 'containers/MathObjects/MathObjectUI'
import {
  MainRow
} from 'containers/MathObjects/components'
import { VARIABLE_SLIDER } from '../metadata'
import SliderValueDisplay from './SliderValueDisplay'
import EvaluatedSlider from './EvaluatedSlider'
import AnimationControls from './AnimationControls'
import animationEngine from 'services/animationEngine'
import { MathInputRHS } from 'containers/MathObjects/containers/MathInput'
import { MathScopeConsumer } from 'containers/MathScopeContext'
import { parser } from 'constants/parsing'
import typeof {
  setProperty as SetProperty
} from 'containers/MathObjects/actions'

const limitStyle = { flex: 0 }

type Props = {
  setProperty: SetProperty,
  id: string,
  isAnimating: bool,
  speedMultiplier: number,
  pingPong: bool,
  endDelay: number,
  value: number,
  manualValue?: string, // entered in MathQuill by user
  min: string,
  max: string,
  step?: string,
  setSliderValue: (id: string, value: number, previousValueIsManual: bool) => void,
  ownEvalErrors: {},
  setError: SetError
}

export default class VariableSlider extends PureComponent<Props> {

  _evaluatedSlider: ?EvaluatedSlider

  static defaultProps = {
    isAnimating: false,
    speedMultiplier: 1,
    pingPong: false,
    endDelay: 0
  }

  constructor(props: Props) {
    super(props)
    // $FlowFixMe
    this.setProperty = this.setProperty.bind(this)
    // $FlowFixMe
    this.onSliderChange = this.onSliderChange.bind(this)
    // $FlowFixMe
    this.renderSlider = this.renderSlider.bind(this)
  }

  setProperty(property: string, value: any) {
    this.props.setProperty(this.props.id, VARIABLE_SLIDER, property, value)
  }

  onSliderChange(value: number) {
    const { id, manualValue } = this.props
    const previousValueIsManual = manualValue !== null
    this.props.setSliderValue(id, value, previousValueIsManual)
  }

  // fork: live value from the animation engine, refreshed a couple times a second
  state: { liveValue: ?number } = { liveValue: null }
  _unsubscribe: ?() => void

  componentWillUnmount() {
    if (this._unsubscribe) { this._unsubscribe() }
  }

  getShown(): { value: number, manualValue: ?string } {
    const { liveValue } = this.state
    if (liveValue === null) {
      return { value: this.props.value, manualValue: this.props.manualValue }
    }
    // rounded: every distinct string stays in the parser cache
    return { value: +liveValue.toFixed(this.getDigits()), manualValue: null }
  }

  // number of decimals follows the step (at least 2, at most 8)
  getDigits() {
    const sv = parseFloat(this.props.step)
    return sv > 0 ? Math.min(8, Math.max(2, Math.ceil(-Math.log10(sv) - 1e-9))) : 2
  }

  componentDidMount() {
    this._unsubscribe = animationEngine.subscribe(
      this.props.id,
      liveValue => this.setState({ liveValue })
    )
    // Force re-render once this._evaluatedSlider has been assigned
    this.forceUpdate()
  }

  static getLaTeX(manualValue: ?string, value: number, numDigits: ?number) {
    if (manualValue !== null && manualValue !== undefined) {
      return manualValue
    }
    return numDigits ? value.toFixed(numDigits) : value.toString()
  }

  render() {
    const { id } = this.props
    const { value, manualValue } = this.getShown()
    const valueText = VariableSlider.getLaTeX(manualValue, value, this.getDigits())
    return (
      <MathObjectUI
        id={id}
        type={VARIABLE_SLIDER}
      >
        <MainRow>
          <SliderValueDisplay
            parentId={id}
            valueText={valueText}
          />
          {this._evaluatedSlider &&
            <AnimationControls
              id={id}
              setProperty={this.setProperty}
              isAnimating={this.props.isAnimating}
              speedMultiplier={this.props.speedMultiplier}
              pingPong={this.props.pingPong}
              endDelay={this.props.endDelay}
              incrementByFraction={this._evaluatedSlider.incrementByFraction}
              incrementByStep={this._evaluatedSlider.incrementByStep}
            />
          }
        </MainRow>
        <MainRow>
          <MathInputRHS
            parentId={id}
            style={limitStyle}
            field='min'
          />
          <MathScopeConsumer>
            {this.renderSlider}
          </MathScopeConsumer>
          <MathInputRHS
            parentId={id}
            style={limitStyle}
            field='max'
          />
        </MainRow>
        <MainRow
          style={{
            justifyContent: 'flex-end',
            alignItems: 'center',
            padding: '2px 6px 0',
            fontSize: '12px',
            color: '#8c8c8c'
          }}
        >
          {t('step')}
          <input
            value={this.props.step || ''}
            placeholder={t('auto')}
            title={t('Slider step (empty = range/100)')}
            onChange={ev => this.setProperty('step', ev.target.value)}
            style={{
              width: '64px',
              marginLeft: '6px',
              border: 'none',
              borderBottom:
                '1px solid ' +
                (this.props.ownEvalErrors && this.props.ownEvalErrors.step ? '#f5222d' : '#bfbfbf'),
              background: 'transparent',
              textAlign: 'right',
              outline: 'none'
            }}
          />
        </MainRow>
      </MathObjectUI>
    )
  }

  renderSlider( { scope }: { scope: Scope } ) {
    const { value, manualValue } = this.getShown()
    const valueText = VariableSlider.getLaTeX(manualValue, value)

    return (
      <EvaluatedSlider
        ref={ref => { this._evaluatedSlider = ref }}
        parentId={this.props.id}
        value={valueText}
        min={this.props.min}
        max={this.props.max}
        step={this.props.step}
        onSliderChange={this.onSliderChange}
        scope={scope}
        parser={parser}
        ownEvalErrors={this.props.ownEvalErrors}
        setError={this.props.setError}
      />
    )
  }

}
