import { t } from 'fork/i18n'
// fork: save the scene to a local .math3d.json file (no server)
import React, { PureComponent } from 'react'
import { Icon } from 'antd'
import { connect } from 'react-redux'
import { setProperty } from 'containers/MathObjects/actions'
import { setCreationDate } from 'services/metadata/actions'
import { setLastSavedState } from 'services/lastSavedState/actions'
import { dehydrate } from 'store/hydration'
import getCameraData from 'services/getCameraData'
import animationEngine from 'services/animationEngine'
import { CAMERA } from 'containers/MathObjects'

class SaveJsonButton extends PureComponent {
  saveCameraData = () => {
    const { position, lookAt } = getCameraData()
    this.props.setProperty('camera', CAMERA, 'relativePosition', position)
    this.props.setProperty('camera', CAMERA, 'relativeLookAt', lookAt)
  }

  saveFile = () => {
    animationEngine.flushAll()
    this.saveCameraData()
    this.props.setCreationDate()
    const state = this.props.getState()
    const payload = { format: 'math3d-scene', version: 1, dehydrated: dehydrate(state) }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const name =
      ((state.metadata && state.metadata.title) || 'scene').replace(/[^\w\u0400-\u04FF-]+/g, '_') ||
      'scene'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${name}.math3d.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    this.props.setLastSavedState()
  }

  render() {
    return (
      <span onPointerDown={this.saveCameraData} onClick={this.saveFile}>
        <Icon type="download" style={{ paddingRight: '4px' }} />
        {t('Save JSON')}
      </span>
    )
  }
}

export default connect(null, { setProperty, setCreationDate, setLastSavedState })(SaveJsonButton)
