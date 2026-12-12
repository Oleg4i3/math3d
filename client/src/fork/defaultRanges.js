// fork: argument ranges that stay in place when "Fill in an example when adding
// objects" is off (all other primary fields are then emptied).
// Cartesian arguments: [-5, 5]; u, v (and t, theta): in terms of pi.
const CART = '\\left[-5,\\ 5\\right]'
const PI = '\\left[-\\pi,\\ \\pi\\right]'
const R = '\\left[0,\\ 5\\right]'

const ranges = {
  PARAMETRIC_CURVE: { range: PI },
  PARAMETRIC_SURFACE: { rangeU: PI, rangeV: PI },
  EXPLICIT_SURFACE: { rangeU: CART, rangeV: CART },
  EXPLICIT_SURFACE_POLAR: { rangeU: R, rangeV: PI },
  IMPLICIT_SURFACE: { rangeX: CART, rangeY: CART, rangeZ: CART },
  VECTOR_FIELD: { rangeX: CART, rangeY: CART, rangeZ: CART }
}

export default function getDefaultRanges(type) {
  return ranges[type] || {}
}
