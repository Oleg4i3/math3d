import { t, tScene, lang, restored } from 'fork/i18n'
// fork: the window that comes with the start example (a piece of cheese)
import React, { useState } from 'react'
import { Modal, Checkbox, Button } from 'antd'
import { setPref } from 'fork/prefs'
import { loadProgressively } from 'fork/progressiveLoad'

import startScene, { START_EXAMPLE_ACTIVE } from 'fork/startScene'

export default function StartExampleModal() {
  const [open, setOpen] = useState(START_EXAMPLE_ACTIVE && !restored)
  const [never, setNever] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pct, setPct] = useState(0)

  const close = () => {
    if (never) setPref('hideStartExample', true)
    setOpen(false)
  }
  // Building the demo blocks the page, so it is loaded in small portions (one object at a time):
  // after each one the browser gets a chance to repaint and the button shows the percentage.
  const showDemo = async () => {
    setBusy(true)
    setPct(0)
    await loadProgressively(tScene(startScene), { onProgress: setPct, quiet: true })
    close()
  }

  return (
    <Modal
      visible={open}
      title={t('Show the demo model?')}
      onCancel={close}
      maskClosable={false}
      footer={[
        <Button key='empty' onClick={close}>{t('No, empty project')}</Button>,
        <Button key='ok' type='primary' loading={busy} onClick={showDemo}>
          {busy ? `${t('Loading the demo…')} ${pct}%` : t('Yes, show the demo')}
        </Button>
      ]}
    >
      <p>
        {lang === 'uk' ? t('demo-text') : <>
        The demo is a mouse inside a wedge of cheese, built from surfaces, a
        parametric curve and line segments. It all rotates because each folder is multiplied by
        the matrix <i>R</i>, which depends on the animated slider <i>a</i>. Drag to rotate, scroll to zoom, and change any formula
        or range on the left to see what happens.
      </>}
      </p>
      <p style={{ marginBottom: 12 }}>
        {lang === 'uk' ? t('demo-more') : <>
        More examples are under <b>{t('Examples')}</b> in the header; your own scenes can be saved and
        opened as JSON files.
      </>}
      </p>
      <Checkbox checked={never} onChange={(e) => setNever(e.target.checked)}>
        {t('Don’t ask again')}
      </Checkbox>
    </Modal>
  )
}
