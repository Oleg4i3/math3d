import { t } from 'fork/i18n'
// These are "fixed" in the sense that they cannot be sorted (dragged/dropped)
const sortableTreeFixedPortion = {
  'setup': [
    'cameraFolder',
    'axes'
  ],
  'cameraFolder': ['camera'],
  'axes': [
    'axis-x',
    'axis-y',
    'axis-z',
    'grid-xy',
    'grid-yz',
    'grid-zx'
  ]
}

const initialState = {
  metaData: {},
  sortableTree: {
    ...sortableTreeFixedPortion,
    root: ['mainFolder'],
    mainFolder: []
  },
  folders: {
    'cameraFolder': {
      'isCollapsed': true,
      'isDropDisabled': true,
      'isDragDisabled': true,
      'description': t('Camera Controls')
    },
    'axes': {
      'isCollapsed': false,
      'isDropDisabled': true,
      'isDragDisabled': true,
      'description': t('Axes and Grids')
    },
    'mainFolder': {
      'description': t('A Folder')
    }
  },
  mathSymbols: {},
  mathGraphics: {
    'camera': {
      type: 'CAMERA'
    },
    'axis-x': {
      'type': 'AXIS',
      'label': 'x'
    },
    'axis-y': {
      'type': 'AXIS',
      'label': 'y',
      'axis': 'y'
    },
    'axis-z': {
      'type': 'AXIS',
      'label': 'z',
      'axis': 'z'
    },
    'grid-xy': {
      'type': 'GRID',
      'axes': 'xy'
    },
    'grid-yz': {
      'type': 'GRID',
      'visible': false,
      'axes': 'yz'
    },
    'grid-zx': {
      'type': 'GRID',
      'visible': false,
      'axes': 'zx'
    }
  },
  sliders: {}
}

const demoState = JSON.parse(JSON.stringify(initialState))
demoState.mathGraphics['1'] = {
  'type': 'EXPLICIT_SURFACE',
  'color': 'rainbow'
}
demoState.sortableTree.mainFolder.push('1')

export { sortableTreeFixedPortion, demoState }
export default initialState
