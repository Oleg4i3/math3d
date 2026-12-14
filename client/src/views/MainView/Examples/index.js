import { t } from 'fork/i18n'
import React from 'react'
import Drawer from 'containers/Drawer'
import ExamplesFromFiles from 'fork/ExamplesFromFiles'

const Examples = (props) => {
  return (
    <Drawer id='examples' slideTo='right'>
      <div style={ { padding: '8px 12px' } }>
        <h3>{t('Examples')}</h3>
        <ExamplesFromFiles />
      </div>
    </Drawer>
  )
}

export default Examples
