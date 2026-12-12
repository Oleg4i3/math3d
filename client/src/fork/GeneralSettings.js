// fork: Settings popover in the header (general checkboxes)
import React from 'react'
import { Icon, Popover, Checkbox, Radio } from 'antd'
import { usePrefs, setPref } from './prefs'
import store from 'store/index'

function IndexBase() {
  const [base, setBase] = React.useState(store.getState().metadata.indexBase || 0)
  React.useEffect(() => store.subscribe(() => setBase(store.getState().metadata.indexBase || 0)), [])
  return (
    <div style={{ marginTop: 8 }}>
      Index starts at (saved with the scene):{' '}
      <Radio.Group size="small" value={base} onChange={e => store.dispatch({ type: 'SET_INDEX_BASE', payload: e.target.value })}>
        <Radio.Button value={0}>0</Radio.Button>
        <Radio.Button value={1}>1</Radio.Button>
      </Radio.Group>
    </div>
  )
}

export default function GeneralSettings() {
  const prefs = usePrefs()
  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 300 }}>
      <Checkbox
        checked={prefs.showComputed}
        onChange={(e) => setPref('showComputed', e.target.checked)}
      >
        Show computed values of variables
      </Checkbox>
      <Checkbox
        style={{ marginLeft: 0, marginTop: 8 }}
        checked={prefs.fillExamples}
        onChange={(e) => setPref('fillExamples', e.target.checked)}
      >
        Fill in an example when adding objects
      </Checkbox>
      <Checkbox
        style={{ marginLeft: 0, marginTop: 8 }}
        checked={!prefs.hideStartExample}
        onChange={(e) => setPref('hideStartExample', !e.target.checked)}
      >
        Show the example scene (cheese) when the page opens
      </Checkbox>
      <IndexBase />
    </div>
  )
  return (
    <Popover content={content} title="Settings" trigger="click" placement="bottomRight">
      <span>
        <Icon type="setting" style={{ paddingRight: '4px' }} />
        Settings
      </span>
    </Popover>
  )
}
