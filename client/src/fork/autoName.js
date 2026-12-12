// fork: default title of variables / functions / sliders / switches = their name.
// A title typed by the user wins; an empty title (or one of the old stock
// titles) falls back to the name, so it follows renames of the variable.
export const AUTO_TITLE_TYPES = new Set(['VARIABLE', 'VARIABLE_SLIDER', 'BOOLEAN_VARIABLE'])
const STOCK_TITLES = new Set(['', 'Variable or Function', 'Variable Slider', 'Toggle Switch'])

const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω'
}

// MathQuill LaTeX of a name -> plain text: f\left(x,y\right) -> f(x,y), V_{iso} -> V_iso
export function latexToPlain(latex) {
  if (!latex) return ''
  return String(latex)
    .replace(/\\left|\\right/g, '')
    .replace(/\\([a-zA-Z]+)/g, (m, w) => GREEK[w] || w)
    .replace(/\\[ ,;:!]/g, ' ')
    .replace(/_\{([^{}]*)\}/g, '_$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function effectiveDescription(type, description, name) {
  if (AUTO_TITLE_TYPES.has(type) && STOCK_TITLES.has(description || '')) {
    return latexToPlain(name)
  }
  return description
}
