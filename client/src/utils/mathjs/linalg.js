// Small dense linear algebra for 3x3 matrices (also 2x2 / nxn for the SVD): eigen- and singular values/vectors.
// Pure numbers, no dependencies, so that it can be tested in node.
const EPS = 1e-12

const toRows = (M) => {
  const a = M && M.toArray ? M.toArray() : M
  if (!Array.isArray(a) || !a.length || !a.every((r) => Array.isArray(r) && r.length === a.length)) {
    throw new Error('a square matrix is expected')
  }
  return a.map((r) => r.map(Number))
}

const norm1 = (A) => Math.max(1e-300, ...A.map((r) => Math.max(...r.map(Math.abs))))
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
const nrm = (a) => Math.sqrt(dot(a, a))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// the largest component becomes positive
function fixSign(v) {
  let k = 0
  v.forEach((x, i) => { if (Math.abs(x) > Math.abs(v[k]) * (1 + 1e-9)) k = i })
  return v[k] < 0 ? v.map((x) => -x) : v
}

// ---------- SVD: one-sided Jacobi, A = U diag(s) V^T ----------
export function svd(Min) {
  const A = toRows(Min)
  const n = A.length
  // columns of A are rotated until they are orthogonal
  const cols = Array.from({ length: n }, (_, j) => A.map((r) => r[j]))
  const V = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const alpha = dot(cols[p], cols[p])
        const beta = dot(cols[q], cols[q])
        const gamma = dot(cols[p], cols[q])
        if (Math.abs(gamma) <= EPS * Math.sqrt(alpha * beta) || gamma === 0) continue
        rotated = true
        const zeta = (beta - alpha) / (2 * gamma)
        const tt = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta))
        const c = 1 / Math.sqrt(1 + tt * tt)
        const s = c * tt
        for (const X of [cols, V]) {
          const xp = X[p].slice()
          const xq = X[q]
          X[p] = xp.map((x, i) => c * x - s * xq[i])
          X[q] = xq.map((x, i) => s * xp[i] + c * x)
        }
      }
    }
    if (!rotated) break
  }
  const sv = cols.map(nrm)
  const order = sv.map((_, i) => i).sort((a, b) => sv[b] - sv[a])
  const s = order.map((i) => sv[i])
  const v = order.map((i) => V[i])
  const smax = s[0] || 0
  let u = order.map((i, k) => (s[k] > 1e-13 * Math.max(smax, 1e-300) ? cols[i].map((x) => x / s[k]) : null))
  // zero singular values: complete U to an orthonormal basis
  if (n === 3) {
    const known = u.filter(Boolean)
    if (known.length === 2) {
      const w = cross(known[0], known[1])
      u = u.map((x) => x || w.map((y) => y / nrm(w)))
    } else if (known.length === 1) {
      const a = known[0]
      const e = Math.abs(a[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]
      let b = cross(a, e); b = b.map((y) => y / nrm(b))
      const c = cross(a, b)
      let first = true
      u = u.map((x) => { if (x) return x; const r = first ? b : c; first = false; return r })
    } else if (known.length === 0) {
      u = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    }
  } else {
    u = u.map((x, k) => x || Array.from({ length: n }, (_, i) => (i === k ? 1 : 0)))
  }
  // signs: the largest component of every right singular vector is positive
  for (let k = 0; k < n; k++) {
    const f = fixSign(v[k])
    if (f !== v[k]) { v[k] = f; u[k] = u[k].map((x) => -x) }
  }
  return { s, U: u, V: v } // U[k], V[k] are the k-th vectors
}

// ---------- eigen: 3x3 ----------
function realCubicRoot(a2, a1, a0) { // x^3 + a2 x^2 + a1 x + a0, the real root of the largest modulus
  const p = a1 - (a2 * a2) / 3
  const q = (2 * a2 * a2 * a2) / 27 - (a2 * a1) / 3 + a0
  const D = (q * q) / 4 + (p * p * p) / 27
  let y
  if (D >= 0) {
    const sq = Math.sqrt(D)
    y = Math.cbrt(-q / 2 + sq) + Math.cbrt(-q / 2 - sq)
  } else {
    const m = 2 * Math.sqrt(-p / 3)
    const th = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * m)))) / 3
    y = [0, 1, 2].map((k) => m * Math.cos(th - (2 * Math.PI * k) / 3)).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a))
  }
  let x = y - a2 / 3
  for (let i = 0; i < 4; i++) { // Newton polish
    const f = ((x + a2) * x + a1) * x + a0
    const df = (3 * x + 2 * a2) * x + a1
    if (!df) break
    const nx = x - f / df
    if (!isFinite(nx)) break
    x = nx
  }
  return x
}

export function eig(Min) {
  const M = toRows(Min)
  if (M.length !== 3) throw new Error('eigenvalues: a 3x3 matrix is expected')
  const scale = norm1(M)
  const tr = M[0][0] + M[1][1] + M[2][2]
  const c2 = M[0][0] * M[1][1] - M[0][1] * M[1][0] + M[0][0] * M[2][2] - M[0][2] * M[2][0] + M[1][1] * M[2][2] - M[1][2] * M[2][1]
  const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  const r = realCubicRoot(-tr, c2, -det)
  // deflation: x^2 + b x + c
  const b = r - tr
  const c = det / r // may be unstable for r ~ 0: use c2 instead
  const cc = Math.abs(r) > 1e-8 * scale ? c : c2 - r * b
  const disc = b * b - 4 * cc
  let lam
  if (disc >= -1e-9 * scale * scale) {
    const sq = Math.sqrt(Math.max(disc, 0))
    lam = [[r, 0], [(-b + sq) / 2, 0], [(-b - sq) / 2, 0]]
    // a double root from the cubic is accurate only to sqrt(eps): average it
    if (sq < 1e-6 * scale) { const m = (lam[1][0] + lam[2][0]) / 2; lam[1][0] = m; lam[2][0] = m }
  } else {
    const sq = Math.sqrt(-disc) / 2
    lam = [[r, 0], [-b / 2, sq], [-b / 2, -sq]]
  }
  lam.sort((x, y) => Math.hypot(y[0], y[1]) - Math.hypot(x[0], x[1]) || y[0] - x[0] || y[1] - x[1])
  // eigenvectors of the real eigenvalues: the null space of M - lambda I
  const vecs = [null, null, null]
  const used = []
  for (let i = 0; i < 3; i++) {
    if (lam[i][1] !== 0) continue
    const l = lam[i][0]
    const mult = lam.filter((z) => z[1] === 0 && Math.abs(z[0] - l) <= 1e-6 * scale).length
    const first = lam.findIndex((z) => z[1] === 0 && Math.abs(z[0] - l) <= 1e-6 * scale)
    if (first !== i) continue
    const A = M.map((row, ri) => row.map((x, ci) => x - (ri === ci ? l : 0)))
    const { s, V } = svd(A)
    const tol = 1e-6 * scale
    const null_ = []
    for (let k = 2; k >= 0; k--) if (s[k] <= tol) null_.push(V[k])
    for (let m = 0; m < mult; m++) vecs[i + m] = null_[m] ? fixSign(null_[m]) : null
    used.push(i)
  }
  return { re: lam.map((z) => z[0]), im: lam.map((z) => z[1]), vecs }
}

export const eigvals = (M) => eig(M).re
export const eigvalsim = (M) => eig(M).im
export const eigvecs = (M) => {
  const { vecs } = eig(M)
  const col = vecs.map((v) => v || [NaN, NaN, NaN])
  return [0, 1, 2].map((r) => col.map((c) => c[r]))
}
export const svdvals = (M) => svd(M).s
export const svdU = (M) => { const { U } = svd(M); return U[0].map((_, r) => U.map((c) => c[r])) }
export const svdV = (M) => { const { V } = svd(M); return V[0].map((_, r) => V.map((c) => c[r])) }
