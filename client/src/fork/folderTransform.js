import { t } from 'fork/i18n'
// fork: a folder may move all its graphics at once: p' = M p + S
import { parser } from 'constants/parsing'

export const hasTransform = (f) => Boolean(f && (f.transformMatrix || f.transformShift))

const plain = (v) => (v && v.toArray ? v.toArray() : v)
const numbers = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite)

// returns a row-major 4x4 array; throws if M or t cannot be used
export function evalTransform(folder, scope) {
  const run = (latex) => plain(parser.parse(latex).eval(scope))
  const M = folder.transformMatrix ? run(folder.transformMatrix) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  if (!(Array.isArray(M) && M.length === 3 && M.every((r) => numbers(plain(r), 3)))) {
    throw new Error(t('M must be a 3×3 matrix of numbers'))
  }
  let t = folder.transformShift ? run(folder.transformShift) : [0, 0, 0]
  if (Array.isArray(t)) t = [].concat(...t.map(plain))
  if (!numbers(t, 3)) throw new Error(t('S must be a vector with 3 numbers'))
  const m = M.map(plain)
  return [...m[0], t[0], ...m[1], t[1], ...m[2], t[2], 0, 0, 0, 1]
}

export const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

export function transformDependencies(folder) {
  const deps = []
  ;['transformMatrix', 'transformShift'].forEach((key) => {
    try { if (folder[key]) deps.push(...parser.parse(folder[key]).dependencies) }
    catch (err) { }
  })
  return deps
}
