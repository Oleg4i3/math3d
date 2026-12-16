// @flow
import React, { PureComponent } from 'react'
import { Button, Icon, InputNumber, Popover, Switch } from 'antd'
import { t } from 'fork/i18n'
import styled from 'styled-components'
import animationEngine from 'services/animationEngine'

window.timers = {}

const AnimationControlsContainer = styled.div`
  display: flex;
  flex: 1;
  align-items:center;
  justify-content: space-around;
`

const AnimationButton = styled(Button)`
  border-color: ${props => props.theme.gray[2]};
  color: ${props => props.theme.gray[5]};
  display: flex;
  align-items: center;
  justify-content: center;
  & i {
    color: ${props => props.theme.gray[5]};
    font-size:100%;
  }
`

const speedDisplay = { cursor: 'default' }
// weird bug: Button.Group seems to display differently in
// development vs production build. why??
// groupStyle seems to fix it.
const groupStyle = { display: 'flex' }

type Props = {
  id: string,
  isAnimating: boolean,
  baseAnimationDuration: number,
  speedMultiplier: number,
  pingPong?: boolean,
  endDelay?: number,
  incrementByFraction: (fraction: number) => void,
  incrementByStep?: (dir: number) => void,
  setProperty: (property: string, value: any) => void
}

const speedValues = [
  1/16,
  1/8,
  1/4,
  1/2,
  3/4,
  1,
  1.5,
  2,
  3,
  4,
  8
]
const speedDisplays = {
  [1/16]: '1/16',
  [1/8]: '1/8',
  [1/4]: '1/4',
  [1/2]: '1/2',
  [3/4]: '3/4',
  '1': '1',
  '1.5': '1.5',
  '2': '2',
  '3': '3',
  '4': '4',
  '8': '8'
}

export default class AnimationControls extends PureComponent<Props> {

  constructor(props: Props) {
    super(props)
    // $FlowFixMe
    this.startAnimation = this.startAnimation.bind(this)
    // $FlowFixMe
    this.stopAnimation = this.stopAnimation.bind(this)
    // $FlowFixMe
    this.incrementSpeed = this.incrementSpeed.bind(this)
    // $FlowFixMe
    this.decrementSpeed = this.decrementSpeed.bind(this)
  }

  startAnimation() {
    this.props.setProperty('isAnimating', true)
    // writes the current value to the store and clears a manually typed one
    this.props.incrementByFraction(0)
    animationEngine.start(this.props.id)
  }

  stopAnimation() {
    animationEngine.stop(this.props.id)
    this.props.setProperty('isAnimating', false)
  }

  // +/- must step from the live value, not from the stale one in the store
  step(dir: number) {
    animationEngine.flush(this.props.id)
    if (this.props.incrementByStep) {
      this.props.incrementByStep(dir)
    }
    else {
      this.props.incrementByFraction(0.01*dir)
    }
  }

  canIncrement() {
    return this.props.speedMultiplier !== speedValues[speedValues.length - 1]
  }
  incrementSpeed() {
    const index = speedValues.indexOf(this.props.speedMultiplier)
    const newIndex = Math.min(index + 1, speedValues.length)
    const newSpeed = speedValues[newIndex]
    this.props.setProperty('speedMultiplier', newSpeed)
    if (this.props.isAnimating) {
      this.stopAnimation()
      this.startAnimation()
    }
  }

  canDecrement() {
    return this.props.speedMultiplier !== speedValues[0]
  }
  decrementSpeed() {
    const index = speedValues.indexOf(this.props.speedMultiplier)
    const newIndex = Math.max(index - 1, 0)
    const newSpeed = speedValues[newIndex]
    this.props.setProperty('speedMultiplier', newSpeed)
    if (this.props.isAnimating) {
      this.stopAnimation()
      this.startAnimation()
    }
  }

  componentDidMount() {
    if (this.props.isAnimating) {
      this.startAnimation()
    }
  }

  // Opening a scene that has a slider with the same id as the previous scene reuses this component:
  // it is not remounted, so componentDidMount does not run and an animated slider would just stand still.
  componentDidUpdate(prevProps: Props) {
    if (this.props.id !== prevProps.id) {
      animationEngine.stop(prevProps.id)
    }
    if (this.props.isAnimating) {
      if (!animationEngine.isRunning(this.props.id)) {
        animationEngine.start(this.props.id)
      }
    }
    else if (prevProps.isAnimating || this.props.id !== prevProps.id) {
      animationEngine.stop(this.props.id)
    }
  }

  componentWillUnmount() {
    animationEngine.stop(this.props.id)
  }

  // fork: ping-pong mode and the pause at the ends of the run
  renderSettings() {
    const { pingPong, endDelay, setProperty } = this.props
    return (
      <div style={ { width: 230 } }>
        <div style={ { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 } }>
          <span>{t('Back and forth')}</span>
          <Switch size='small' checked={!!pingPong} onChange={checked => setProperty('pingPong', checked)} />
        </div>
        <div style={ { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } }>
          <span>{t('Pause at the ends, s')}</span>
          <InputNumber
            size='small'
            min={0}
            max={60}
            step={0.5}
            style={ { width: 70 } }
            value={endDelay || 0}
            onChange={value => setProperty('endDelay', Number(value) > 0 ? Number(value) : 0)}
          />
        </div>
      </div>
    )
  }

  render() {
    const { speedMultiplier } = this.props
    return (
      <AnimationControlsContainer>
        <AnimationButton
          shape='circle'
          size='small'
          value={this.props.isAnimating}
          onClick={e => {
            // e.target.value is a string, so convert to bool:
            if (e.currentTarget.value === 'false') {
              this.startAnimation()
            }
            else {
              this.stopAnimation()
            }
          } }
        >
          <Icon type={
            this.props.isAnimating
              ? 'pause'
              : 'caret-right'
          } />
        </AnimationButton>
        <Button.Group size='small' style={groupStyle}>
          <AnimationButton
            onClick={this.decrementSpeed}
            disabled={!this.canDecrement()}
          >
            <Icon type="backward" />
          </AnimationButton>
          <AnimationButton disabled={true} style={speedDisplay}>
            {speedDisplays[speedMultiplier]}
            <Icon type="close" style={ { fontSize: '75%' } } />
          </AnimationButton>
          <AnimationButton
            onClick={this.incrementSpeed}
            disabled={!this.canIncrement()}
          >
            <Icon type="forward" />
          </AnimationButton>
        </Button.Group>
        <Popover
          trigger='click'
          placement='bottom'
          title={t('Animation')}
          content={this.renderSettings()}
        >
          <AnimationButton
            shape='circle'
            size='small'
            title={t('Animation settings: back and forth, pause at the ends')}
          >
            <Icon type={this.props.pingPong ? 'swap' : 'setting'} />
          </AnimationButton>
        </Popover>
        <Button.Group size='small' style={groupStyle}>
          <AnimationButton
            onClick={() => this.step(-1)}
          >
            <Icon type="minus" />
          </AnimationButton>
          <AnimationButton
            onClick={() => this.step(1)}
          >
            <Icon type="plus" />
          </AnimationButton>
        </Button.Group>
      </AnimationControlsContainer>

    )
  }

}
