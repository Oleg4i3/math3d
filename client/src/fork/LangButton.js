import React from 'react'
import { lang, switchLang } from 'fork/i18n'
import { dehydrate } from 'store/hydration'
import getCameraData from 'services/getCameraData'
import animationEngine from 'services/animationEngine'

export default function LangButton() {
  const change = () => {
    animationEngine.flushAll()
    const store = window.__m3dStore
    const { position, lookAt } = getCameraData()
    const scene = dehydrate(store.getState())
    scene.mathGraphics = scene.mathGraphics || {}
    scene.mathGraphics.camera = { ...scene.mathGraphics.camera, type: 'CAMERA', relativePosition: position, relativeLookAt: lookAt }
    switchLang(scene)
  }
  return <span onClick={change}>{lang === 'uk' ? 'EN' : 'UA'}</span>
}
