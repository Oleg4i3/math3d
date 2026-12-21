import { t } from 'fork/i18n'
// fork: open a scene from a local .json file (accepts both {format,dehydrated} and a bare dehydrated state)
import React, { PureComponent } from 'react'
import { Icon, message } from 'antd'
import { connect } from 'react-redux'
import { loadDehydratedState } from 'store/actions'
import { setLastSavedState } from 'services/lastSavedState/actions'
import { loadProgressively } from 'fork/progressiveLoad'

class OpenJsonButton extends PureComponent {
  input = null

  onChange = (ev) => {
    const file = ev.target.files && ev.target.files[0]
    ev.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        const state = parsed && parsed.dehydrated ? parsed.dehydrated : parsed
        if (!state || typeof state !== 'object') throw new Error('not a scene object')
        loadProgressively(state).catch((err) => message.error(`Cannot open scene: ${err.message}`))
      } catch (err) {
        message.error(`Cannot open scene: ${err.message}`)
      }
    }
    reader.onerror = () => message.error('Cannot read file')
    reader.readAsText(file)
  }

  render() {
    return (
      <span onClick={() => this.input && this.input.click()}>
        <Icon type="upload" style={{ paddingRight: '4px' }} />
        {t('Open JSON')}
        <input
          ref={(el) => {
            this.input = el
          }}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onClick={(e) => e.stopPropagation()}
          onChange={this.onChange}
        />
      </span>
    )
  }
}

export default connect(null, { loadDehydratedState, setLastSavedState })(OpenJsonButton)
