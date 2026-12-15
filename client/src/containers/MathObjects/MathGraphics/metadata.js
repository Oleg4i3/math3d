// @flow
import { t } from 'fork/i18n'
import 'fork/words'
import type { MetaData } from './types'

function genDescription(defaultDescription: string) {
  return {
    inputType: 'text',
    defaultValue: defaultDescription,
    isPrimary: true
  }
}

const universal: MetaData = {
  color: {
    inputType: 'text',
    defaultValue: '#3090FF',
    isPrimary: true
  },
  visible: {
    inputType: 'boolean',
    defaultValue: true,
    isPrimary: true
  },
  opacity: {
    inputType: 'math',
    defaultValue: '1'
  },
  zIndex: {
    inputType: 'math',
    defaultValue: '0',
    label: t('z-index')
  },
  zBias: {
    inputType: 'math',
    defaultValue: '0',
    label: t('z-bias')
  },
  calculatedVisibility: {
    inputType: 'math',
    defaultValue: '',
    allowEmpty: true,
    label: t('calculated visibility')
  }
}

const labeled: MetaData = {
  label: {
    inputType: 'text',
    defaultValue: ''
  },
  labelVisible: {
    inputType: 'boolean',
    defaultValue: false,
    label: t('label visible')
  },
  // fork: label font size in px (was fixed at 16)
  labelSize: {
    inputType: 'math',
    defaultValue: '16',
    label: t('label size')
  }
}

// ---------- Axis ---------- //
const axisSpecific: MetaData = {
  color: {
    inputType: 'text',
    defaultValue: '#808080',
    isPrimary: true
  },
  min: {
    inputType: 'math',
    defaultValue: '-5',
    isPrimary: true
  },
  max: {
    inputType: 'math',
    defaultValue: '+5',
    isPrimary: true
  },
  axis: {
    inputType: 'text',
    defaultValue: 'x',
    isPrimary: true
  },
  scale: {
    inputType: 'math',
    defaultValue: '1',
    isPrimary: true
  },
  labelVisible: {
    inputType: 'boolean',
    defaultValue: true,
    label: t('label visible')
  },
  arrow: {
    inputType: 'boolean',
    defaultValue: false,
    label: t('arrowhead')
  },
  ticksVisible: {
    inputType: 'boolean',
    defaultValue: true,
    label: t('ticks visible')
  },
  size: {
    inputType: 'math',
    defaultValue: '2'
  },
  width: {
    inputType: 'math',
    defaultValue: '1'
  }
}

export const axisMeta: MetaData = {
  ...universal,
  ...labeled,
  ...axisSpecific
}

// ---------- Grid ---------- //
const gridSpecific: MetaData = {
  color: {
    inputType: 'text',
    defaultValue: '#808080',
    isPrimary: true
  },
  width: {
    inputType: 'math',
    defaultValue: '1/2'
  },
  divisions: {
    inputType: 'math',
    defaultValue: '\\left[10,\\ 10\\right]'
  },
  snap: {
    inputType: 'boolean',
    defaultValue: false
  }
}

export const gridMeta: MetaData = {
  ...universal,
  ...gridSpecific
}

// ---------- Point ---------- //
const pointSpecific: MetaData = {
  description: genDescription(t('Point')),
  coords: {
    inputType: 'math',
    defaultValue: '\\left[0,0,0\\right]',
    isPrimary: true
  },
  size: {
    inputType: 'math',
    defaultValue: '16'
  }
}

export const pointMeta: MetaData = {
  ...universal,
  ...labeled,
  ...pointSpecific
}

// ---------- Line ---------- //
const lineLike: MetaData = {
  size: {
    inputType: 'math',
    defaultValue: '6'
  },
  width: {
    inputType: 'math',
    defaultValue: '4'
  },
  start: {
    inputType: 'boolean',
    defaultValue: false
  },
  end: {
    inputType: 'boolean',
    defaultValue: false
  }
}

const lineSpecific: MetaData = {
  description: genDescription(t('Line')),
  coords: {
    inputType: 'math',
    defaultValue: '\\left[\\left[1,1,1\\right], \\left[-1,1,-1\\right]\\right]',
    isPrimary: true
  }
}

export const lineMeta: MetaData = {
  ...universal,
  ...labeled,
  ...lineLike,
  ...lineSpecific
}

// ---------- Vector ---------- //
const vectorSpecific: MetaData = {
  components: {
    inputType: 'math',
    defaultValue: '\\left[3,2,1\\right]',
    isPrimary: true
  },
  tail: {
    inputType: 'math',
    defaultValue: '\\left[0,0,0\\right]'
  },
  end: {
    inputType: 'boolean',
    defaultValue: true
  }
}

export const vectorMeta: MetaData = {
  ...universal,
  ...labeled,
  ...lineLike,
  ...vectorSpecific
}

// ---------- ParametricCurve ---------- //
const parametricCurveSpecific: MetaData = {
  expr: {
    inputType: 'math',
    defaultValue: '_f(t)=\\left[\\cos\\left(t\\right),\\ \\sin\\left(t\\right),\\ t\\right]',
    isPrimary: true
  },
  range: {
    inputType: 'math',
    defaultValue: '\\left[-2\\pi,\\ 2\\pi\\right]',
    isPrimary: true
  },
  samples: {
    inputType: 'math',
    defaultValue: '128'
  }
}

export const parametricCurveMeta: MetaData = {
  ...universal,
  ...lineLike,
  ...parametricCurveSpecific
}

// ---------- ParametricSurface ---------- //

const surfaceLike: MetaData = {
  shaded: {
    inputType: 'boolean',
    defaultValue: true
  },
  opacity: {
    inputType: 'math',
    defaultValue: '0.75'
  }
}

function makeParametricSamplesAndGrid(labelU: string, labelV: string) {
  return {
    uSamples: {
      inputType: 'math',
      defaultValue: '64',
      label: `${labelU} samples`
    },
    vSamples: {
      inputType: 'math',
      defaultValue: '64',
      label: `${labelV} samples`
    },
    gridU: {
      inputType: 'math',
      defaultValue: '8',
      label: `${labelU} gridlines`
    },
    gridV: {
      inputType: 'math',
      defaultValue: '8',
      label: `${labelV} gridlines`
    }
  }
}

const parametricSurfacaSpecific: MetaData = {
  expr: {
    inputType: 'math',
    defaultValue: '_f(u,v)=\\left[v\\cdot\\cos\\left(u\\right),v\\cdot\\sin\\left(u\\right),v\\right]',
    isPrimary: true
  },
  rangeU: {
    inputType: 'math',
    defaultValue: '\\left[-\\pi,\\ \\pi\\right]',
    isPrimary: true
  },
  rangeV: {
    inputType: 'math',
    defaultValue: '\\left[-3, 3\\right]',
    isPrimary: true
  },
  colorExpr: {
    isPrimary: true,
    inputType: 'math',
    defaultValue: '_f(X, Y, Z, u, v)=mod(Z, 1)'
  },
  gridOpacity: {
    inputType: 'math',
    defaultValue: '0.5'
  },
  gridWidth: {
    inputType: 'math',
    defaultValue: '2'
  },
  ...makeParametricSamplesAndGrid('u', 'v')
}

export const parametricSurfacaMeta: MetaData = {
  ...universal,
  ...surfaceLike,
  ...parametricSurfacaSpecific
}

// ---------- Explicit Surface (Rectangular) ---------- //

export const explicitSurfaceMeta: MetaData = {
  ...parametricSurfacaMeta,
  ...makeParametricSamplesAndGrid('x', 'y'),
  expr: {
    inputType: 'math',
    defaultValue: '_f(x,y)=x^2-y^2',
    isPrimary: true
  },
  rangeU: {
    inputType: 'math',
    defaultValue: '\\left[-2,\\ 2\\right]',
    isPrimary: true
  },
  rangeV: {
    inputType: 'math',
    defaultValue: '\\left[-2,\\ 2\\right]',
    isPrimary: true
  },
  colorExpr: {
    isPrimary: true,
    inputType: 'math',
    defaultValue: '_f(X, Y, Z, x, y)=mod(Z, 1)'
  }
}

// ---------- ExplicitSurface Polar ---------- //

export const explicitSurfacePolarMeta: MetaData = {
  ...parametricSurfacaMeta,
  ...makeParametricSamplesAndGrid('r', '\u03B8'), // \u03B8 is lowercase theta
  expr: {
    inputType: 'math',
    defaultValue: '_f(r,\\theta)=\\frac{1}{4}r^2\\cdot\\cos\\left(3\\theta\\right)',
    isPrimary: true
  },
  rangeU: {
    inputType: 'math',
    defaultValue: '\\left[0,\\ 3\\right]',
    isPrimary: true
  },
  rangeV: {
    inputType: 'math',
    defaultValue: '\\left[-\\pi,\\ \\pi\\right]',
    isPrimary: true
  },
  colorExpr: {
    isPrimary: true,
    inputType: 'math',
    defaultValue: '_f(X, Y, Z, r, \\theta)=mod(Z, 1)'
  }
}

// ---------- Implicit Surface ---------- //
const implicitSurfaceSpecific: MetaData = {
  colorExpr: {
    isPrimary: true,
    inputType: 'math',
    defaultValue: '_f(X, Y, Z)=Z'
  },
  lhs: {
    inputType: 'math',
    defaultValue: '_f(x,y,z)=x^2+y^2',
    isPrimary: true
  },
  rhs: {
    inputType: 'math',
    defaultValue: '_f(x,y,z)=z^2+1',
    isPrimary: true
  },
  samples: {
    inputType: 'math',
    defaultValue: '24'
  },
  smooth: {
    inputType: 'math',
    defaultValue: '1',
    label: t('smoothing (0-3)')
  },
  gridX: { inputType: 'math', defaultValue: '8', label: t('x gridlines') },
  gridY: { inputType: 'math', defaultValue: '8', label: t('y gridlines') },
  gridZ: { inputType: 'math', defaultValue: '8', label: t('z gridlines') },
  gridOpacity: { inputType: 'math', defaultValue: '0.7' },
  gridWidth: { inputType: 'math', defaultValue: '2' },
  opacity: {
    inputType: 'math',
    defaultValue: '1'
  }
}

const volumetricRange = {
  rangeX: {
    inputType: 'math',
    defaultValue: '\\left[-5,\\ 5\\right]',
    isPrimary: true
  },
  rangeY: {
    inputType: 'math',
    defaultValue: '\\left[-5,\\ 5\\right]',
    isPrimary: true
  },
  rangeZ: {
    inputType: 'math',
    defaultValue: '\\left[-5,\\ 5\\right]',
    isPrimary: true
  }
}

export const implicitSurfaceMeta: MetaData = {
  ...universal,
  ...surfaceLike,
  ...volumetricRange,
  ...implicitSurfaceSpecific
}

// ---------- Vector Field ---------- //
const vectorFieldSpecific: MetaData = {
  expr: {
    inputType: 'math',
    defaultValue: '_f(x,y,z)=\\frac{[y,\\ -x,\\ 0]}{x^2+y^2}',
    isPrimary: true
  },
  colorExpr: {
    isPrimary: true,
    inputType: 'math',
    defaultValue: '_f(m)=sqrt(m)'
  },
  fieldLines: {
    inputType: 'boolean',
    defaultValue: true,
    label: t('field lines (off: arrows)')
  },
  seedPlane: {
    inputType: 'math',
    defaultValue: '[2, 0]',
    allowEmpty: true,
    label: t('seed plane [±axis, offset]')
  },
  slice: {
    inputType: 'math',
    defaultValue: '',
    allowEmpty: true,
    label: t('slice plane [axis, offset] (axis 0 or empty: off)')
  },
  sliceFrame: {
    inputType: 'boolean',
    defaultValue: true,
    label: t('slice plane frame')
  },
  stopSpheres: {
    inputType: 'math',
    defaultValue: '',
    allowEmpty: true,
    label: t('stop spheres [[x, y, z, r], ...] (lines end inside)')
  },
  sliceHeatmap: {
    inputType: 'boolean',
    defaultValue: false,
    label: t('slice heat map (field magnitude)')
  },
  autoSeed: {
    inputType: 'boolean',
    defaultValue: false,
    label:
      t('auto seed from stop spheres')
  },
  seedPattern: {
    inputType: 'text',
    defaultValue: 'grid',
    label: t('seed pattern: grid | rings')
  },
  lines: {
    inputType: 'math',
    defaultValue: '36',
    label: t('lines (for seed plane)')
  },
  seeds: {
    inputType: 'math',
    defaultValue: '',
    allowEmpty: true,
    label: t('seed points (list)')
  },
  samples: {
    inputType: 'math',
    defaultValue: '[4, 4, 3]',
    label: t('grid seeds [nx, ny, nz] (slice: normal axis ignored)')
  },
  scale: {
    inputType: 'math',
    defaultValue: '1',
    label: t('arrow scale (arrows mode)')
  },
  width: {
    inputType: 'math',
    defaultValue: '2'
  },
  end: {
    inputType: 'boolean',
    defaultValue: true,
    label: t('arrowheads')
  },
  arrowCount: {
    inputType: 'math',
    defaultValue: '2',
    label: t('arrows per line')
  },
  size: {
    inputType: 'math',
    defaultValue: '6',
    label: t('arrowhead size')
  }
}

export const vectorFieldMeta: MetaData = {
  ...universal,
  ...volumetricRange,
  ...vectorFieldSpecific
}

// ---------- Camera ---------- //
export const cameraMeta: MetaData = {
  isOrthographic: {
    inputType: 'boolean',
    defaultValue: false,
    isPrimary: true
  },
  // fork: depth of perspective, 0..1 (1 = ordinary perspective, 0 = orthographic-like)
  perspective: {
    inputType: 'text',
    defaultValue: 1,
    isPrimary: true
  },
  isPanEnabled: {
    inputType: 'boolean',
    defaultValue: true,
    isPrimary: true
  },
  isZoomEnabled: {
    inputType: 'boolean',
    defaultValue: true,
    isPrimary: true
  },
  isRotateEnabled: {
    inputType: 'boolean',
    defaultValue: true,
    isPrimary: true
  },
  relativePosition: {
    inputType: 'numericArray',
    defaultValue: [0.5, -2.0, 0.5],
    isPrimary: true
  },
  relativeLookAt: {
    inputType: 'numericArray',
    defaultValue: [0, 0, 0],
    isPrimary: true
  },
  computedPosition: {
    inputType: 'math',
    defaultValue: '\\left[-6, -4, 2\\right]',
    isPrimary: true
  },
  computedLookAt: {
    inputType: 'math',
    defaultValue: '\\left[0, 0, 0\\right]',
    isPrimary: true
  },
  useComputed: {
    inputType: 'boolean',
    defaultValue: false,
    isPrimary: true
  }
}
