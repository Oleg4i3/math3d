// fork: every new graphic gets the first palette colour that is not in use yet
import MathGraphics from 'containers/MathObjects/MathGraphics'

const PALETTE = ['#3090FF', '#E74C3C', '#27AE60', '#9B59B6', '#F39C12', '#16A085', '#E84393', '#8D6E63']

export function withNewColor(type, settings) {
  const graphic = MathGraphics[type]
  const color = graphic && graphic.defaultSettings.color
  // symbols, folders and colour-mapped objects keep their defaults
  if (!color || color[0] !== '#') return settings
  const graphics = Object.values(window.__m3dStore.getState().mathGraphics)
  const used = new Set(graphics.map((g) => String(g.color).toUpperCase()))
  const count = graphics.length
  const free = PALETTE.find((c) => !used.has(c.toUpperCase()))
  return { ...settings, color: free || PALETTE[count % PALETTE.length] }
}
