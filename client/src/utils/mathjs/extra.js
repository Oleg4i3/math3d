import { t } from 'fork/i18n'
// fork: functions known to the newer math3d (and a few aliases)
import math from './custom'
import { eigvals, eigvalsim, eigvecs, svdvals, svdU, svdV } from './linalg'

const arr = (x) => (x && x.toArray ? x.toArray() : x)

export function installExtra() {
  // the built-in range and identity need BigNumber, which this build does not have:
  // drop them without reading them, so that import does not try to create them
  ;['range', 'identity'].forEach((name) => {
    delete math[name]
    delete math.expression.mathWithTransform[name]
  })
  const unit = (k) => [0, 1, 2].map((i) => (i === k ? 1 : 0))
  math.import({
    ln: (x) => math.log(x),
    logb: (x, b) => math.log(x, b),
    root: (x, n) => {
      if (x >= 0) return Math.pow(x, 1 / n)
      return Math.abs(n % 2) === 1 ? -Math.pow(-x, 1 / n) : NaN
    },
    range: (a, b, step = 1) => {
      const n = Math.floor((b - a) / step + 1e-9) + 1
      if (!(n >= 0 && n <= 2000)) throw new Error(t('range: from 0 to 2000 values'))
      return Array.from({ length: n }, (_, i) => a + i * step)
    },
    identity: (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))),
    eigvals, eigvalsim, eigvecs, svdvals, svdU, svdV,
    heaviside: (x) => (x < 0 ? 0 : x > 0 ? 1 : 0.5),
    cases: (...a) => {
      for (let i = 0; i + 1 < a.length; i += 2) if (a[i + 1]) return arr(a[i])
      return a.length % 2 ? arr(a[a.length - 1]) : NaN
    },
    andf: (a, b) => Number(Boolean(a && b)),
    orf: (a, b) => Number(Boolean(a || b)),
    notf: (a) => Number(!a),
    ihat: unit(0), jhat: unit(1), khat: unit(2),
    xhat: unit(0), yhat: unit(1), zhat: unit(2),
    arctan2: (y, x) => Math.atan2(y, x),
    arccot: (x) => math.acot(x),
    arcsec: (x) => math.asec(x),
    arccsc: (x) => math.acsc(x),
    arccoth: (x) => math.acoth(x),
    arcsech: (x) => math.asech(x),
    arccsch: (x) => math.acsch(x)
  }, { override: true })
}
