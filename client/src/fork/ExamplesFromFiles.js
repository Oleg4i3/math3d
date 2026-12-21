import { t, tScene } from 'fork/i18n'
// fork: list of local example scenes (embedded in window.__M3D_EXAMPLES at build time, plus optional examples.json)
import React, { useState, useEffect } from 'react'
import { message } from 'antd'
import { connect } from 'react-redux'
import { loadDehydratedState } from 'store/actions'
import { setLastSavedState } from 'services/lastSavedState/actions'
import { closeDrawer } from 'containers/Drawer/actions'
import { loadProgressively } from 'fork/progressiveLoad'

function ExamplesFromFiles(props) {
  const [list, setList] = useState(window.__M3D_EXAMPLES || [])
  useEffect(() => {
    try {
      fetch('examples.json', { cache: 'no-store' })
        .then((x) => (x.ok ? x.json() : null))
        .then((m) => {
          if (!Array.isArray(m) || !m.length) return
          const base = window.__M3D_EXAMPLES || []
          const have = {}
          const out = base.slice()
          base.forEach((b) => {
            have[b.file] = 1
          })
          m.forEach((e) => {
            if (e && e.file && !have[e.file]) {
              out.push({
                file: e.file,
                title: e.title || e.file,
                description: e.description || '',
                scene: null
              })
            }
          })
          setList(out)
        })
        .catch(() => {})
    } catch (e) {}
  }, [])

  function go(sc) {
    try {
      const state = tScene(sc && sc.dehydrated ? sc.dehydrated : sc)
      if (!state || typeof state !== 'object') throw new Error('not a scene object')
      props.closeDrawer('examples')
      loadProgressively(state).catch((er) => message.error(`Cannot open example: ${er.message}`))
    } catch (er) {
      message.error(`Cannot open example: ${er.message}`)
    }
  }

  function open(it) {
    if (it.scene) return go(it.scene)
    return fetch(encodeURI(it.file))
      .then((x) => x.json())
      .then(go)
      .catch((er) => message.error(`Cannot load ${it.file}: ${er.message}`))
  }

  if (!list.length) {
    return (
      <p style={{ padding: '8px' }}>
        No local examples found. Put *.json scenes next to this page and rebuild (embed_examples.py) or
        list them in examples.json.
      </p>
    )
  }
  return (
    <ul>
      {list.map((it, i) => (
        <li key={i}>
          <a
            href="#"
            onClick={(ev) => {
              ev.preventDefault()
              open(it)
            }}
          >
            {t(it.title)}
          </a>
          {it.description ? <span> — {it.description}</span> : null}
        </li>
      ))}
    </ul>
  )
}

export default connect(null, { loadDehydratedState, setLastSavedState, closeDrawer })(ExamplesFromFiles)
