// fork: slider for the depth of perspective of the camera (0 = orthographic-like, 1 = ordinary)
import React from 'react'
import { Slider } from 'antd'
import { connect } from 'react-redux'
import { setProperty } from 'containers/MathObjects/actions'

function PerspectiveSlider(props) {
  const { value, disabled, onChange } = props
  return (
    <Slider
      style={{ flex: 1, minWidth: 80, margin: '0 10px' }}
      min={0}
      max={1}
      step={0.01}
      value={typeof value === 'number' ? value : 1}
      disabled={disabled}
      onChange={onChange}
    />
  )
}

const mapState = ({ mathGraphics }, { parentId }) => ({
  value: mathGraphics[parentId].perspective,
  disabled: !!mathGraphics[parentId].isOrthographic
})
const mapDispatch = (dispatch, { parentId }) => ({
  onChange: (v) => dispatch(setProperty(parentId, 'CAMERA', 'perspective', v))
})
export default connect(mapState, mapDispatch)(PerspectiveSlider)
