import { t } from 'fork/i18n'
import { installExtra } from './extra'
// fork: if() and indexed variables
export function installIndexing(math) {
  // compiling is far more expensive than evaluating, and these nodes live as long as the parsed expression
  const compiled = new WeakMap()
  const compileOnce = node => {
    let code = compiled.get(node)
    if (!code) { code = node.compile(); compiled.set(node, code) }
    return code
  }
  const run = (node, scope) => {
    const v = compileOnce(node).eval(scope)
    return v && v.isMatrix ? v.toArray() : v
  }
  function iff(args, _m, scope) {
    if (args.length < 2 || args.length > 3) throw new Error('if(condition, then, else)')
    const cond = run(args[0], scope)
    if (cond === true || Number(cond) > 0) return run(args[1], scope)
    return args[2] ? run(args[2], scope) : NaN
  }
  iff.rawArgs = true
  // sub_("x", "x_3", _ib, index...)
  function sub_(args, _m, scope) {
    const base = args[0].value, full = args[1].value, idx = args.slice(3)
    let v = scope[base]
    if (v && v.isMatrix) v = v.toArray()
    if (!Array.isArray(v)) {
      if (full && scope[full] !== undefined) return scope[full]
      throw new Error('Undefined symbol ' + (full || base))
    }
    // x_k with k not defined by the user means the whole array
    if (idx.every(a => a.isSymbolNode && a.name.length === 1 && scope[a.name] === undefined)) return v
    const first = run(args[2], scope)
    return idx.reduce((acc, a) => {
      const i = run(a, scope), n = Math.round(i) - first
      if (!Array.isArray(acc) || typeof i !== 'number' || Math.abs(i - Math.round(i)) > 1e-9 || n < 0 || n >= acc.length) {
        throw new Error('Index ' + i + ' is out of range for ' + base)
      }
      return acc[n]
    }, v)
  }
  sub_.rawArgs = true
  const pick = (v, args, scope, first, label) => args.reduce((acc, a) => {
    const i = run(a, scope), n = Math.round(i) - first
    if (!Array.isArray(acc) || typeof i !== 'number' || Math.abs(i - Math.round(i)) > 1e-9 || n < 0 || n >= acc.length) {
      throw new Error('Index ' + i + ' is out of range for ' + label)
    }
    return acc[n]
  }, v)
  // at_(array expression, _ib, index...) : x[i], f(t)[i]
  function at_(args, _m, scope) {
    return pick(run(args[0], scope), args.slice(2), scope, run(args[1], scope), String(args[0]))
  }
  at_.rawArgs = true
  // list(expr, k, n) : [expr for k = first index ... first + n - 1]
  function list(args, _m, scope) {
    if (args.length !== 3 || !args[1].isSymbolNode) throw new Error('list(expression, k, count)')
    const n = run(args[2], scope), first = Number(scope._ib || 0)
    if (!(n >= 1 && n <= 2000)) throw new Error(t('list: count must be from 1 to 2000'))
    const code = compileOnce(args[0])
    // the scope may be a prototype-chained child scope, so it is extended with Object.create, not copied
    return Array.from({ length: Math.floor(n) }, (_, i) => {
      const v = code.eval(Object.assign(Object.create(scope), { [args[1].name]: first + i }))
      return v && v.isMatrix ? v.toArray() : v
    })
  }
  list.rawArgs = true
  // fork: |x|. A number gives its modulus, a vector its length
  const mag = (x) => {
    const a = x && x.toArray ? x.toArray() : x
    if (!Array.isArray(a)) return math.abs(a)
    const rows = a.map((r) => (r && r.toArray ? r.toArray() : r))
    if (rows.length > 1 && rows.some((r) => Array.isArray(r) && r.length > 1)) {
      throw new Error(t('|M| of a matrix is not defined here; use det(M)'))
    }
    const flat = [].concat(...rows)
    return math.sqrt(flat.reduce((s, v) => math.add(s, math.multiply(math.abs(v), math.abs(v))), 0))
  }
  math.import({ if: iff, sub_, at_, list, mag }, { override: true })
  installExtra()
}

const split = s => {
  const out = []
  let d = 0, last = 0
  for (let i = 0; i < s.length; i++) {
    if ('{(['.includes(s[i])) d++
    else if ('})]'.includes(s[i])) d--
    else if (s[i] === ',' && d === 0) { out.push(s.slice(last, i)); last = i + 1 }
  }
  out.push(s.slice(last))
  return out
}

// x_3, x_{k+1}, M_{i,j} in LaTeX -> sub_(...) ; definition names on the LHS stay as they are
export function indexPre(tex) {
  const re = /([a-zA-Z]+)_/g
  let out = '', pos = 0, m
  while ((m = re.exec(tex))) {
    if (tex[m.index - 1] === '\\') continue
    let end = re.lastIndex, inner
    if (tex[end] === '{') {
      let d = 0
      for (; end < tex.length; end++) {
        if (tex[end] === '{') d++
        else if (tex[end] === '}' && --d === 0) break
      }
      inner = tex.slice(re.lastIndex + 1, end++)
    } else inner = tex[end++] || ''
    // words such as V_{iso}, d_{sep} are names, not indices
    if (!inner.trim() || /^[a-zA-Z]{2,}$/.test(inner)) continue
    if (m.index === 0 && /^\s*(=|\\left\()/.test(tex.slice(end))) continue
    const full = /^[a-zA-Z0-9]+$/.test(inner) ? m[1] + '_' + inner : ''
    out += tex.slice(pos, m.index) + ` sub_("${m[1]}","${full}",_ib,${split(inner).map(indexPre).join(',')})`
    pos = re.lastIndex = end
  }
  return out + tex.slice(pos)
}
