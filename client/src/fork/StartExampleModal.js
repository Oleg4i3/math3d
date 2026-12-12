// fork: the window that comes with the start example (a piece of cheese)
import React, { useState } from 'react'
import { Modal, Checkbox, Button } from 'antd'
import { setPref } from 'fork/prefs'
import { loadDehydratedState } from 'store/actions'
import initialState from 'store/initialState'
import { setLastSavedState } from 'services/lastSavedState/actions'

import { START_EXAMPLE_ACTIVE } from 'fork/startScene'

export default function StartExampleModal() {
  const [open, setOpen] = useState(START_EXAMPLE_ACTIVE)
  const [never, setNever] = useState(false)

  const close = () => {
    if (never) setPref('hideStartExample', true)
    setOpen(false)
  }
  const startEmpty = () => {
    const store = window.__m3dStore
    if (store) {
      store.dispatch(loadDehydratedState(initialState))
      store.dispatch(setLastSavedState())
    }
    close()
  }

  return (
    <Modal
      visible={open}
      title='Example: a piece of cheese'
      onCancel={close}
      maskClosable={false}
      footer={[
        <Button key='empty' onClick={startEmpty}>Start with an empty scene</Button>,
        <Button key='ok' type='primary' onClick={close}>Explore the example</Button>
      ]}
    >
      <p>
        This is a sample scene: a mouse inside a wedge of cheese, built from surfaces, a
        parametric curve and line segments. It all rotates because each folder is multiplied by
        the matrix <i>R</i>, which depends on the animated slider <i>a</i>. Drag to rotate, scroll to zoom, and change any formula
        or range on the left to see what happens.
      </p>
      <p style={{ marginBottom: 12 }}>
        More examples are under <b>Examples</b> in the header; your own scenes can be saved and
        opened as JSON files.
      </p>
      <Checkbox checked={never} onChange={(e) => setNever(e.target.checked)}>
        Do not show this example again
      </Checkbox>
    </Modal>
  )
}
