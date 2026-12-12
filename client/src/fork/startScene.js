// fork: the scene shown on the first start (see StartExampleModal); same content as demos/cheese.math3d.json
import { getPref } from 'fork/prefs'

// decided once, when the page opens: the cheese is shown until the user ticks "do not show again"
export const START_EXAMPLE_ACTIVE = !getPref('hideStartExample')

export default {
  "metadata": {
    "title": "Cheese wedge",
    "versionAtCreation": "1.3.0"
  },
  "sortableTree": {
    "root": [
      "mainFolder",
      "tailFolder",
      "headFolder"
    ],
    "mainFolder": [
      "8",
      "9",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7"
    ],
    "tailFolder": [
      "m_tail",
      "m_tailtip"
    ],
    "headFolder": [
      "m_head",
      "m_snout",
      "m_earL",
      "m_1",
      "m_nose",
      "m_2",
      "m_3",
      "m_5",
      "m_whiskers",
      "m_whiskers2"
    ]
  },
  "mathGraphics": {
    "1": {
      "type": "EXPLICIT_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(x,y)=if\\left(\\left((x+2)^2+y^2>4\\right)\\cdot\\left((x-2)^2+\\left(y-1\\right)^2>1\\right),\\ 1,\\ NaN\\right)",
      "rangeU": "\\left[-5,\\ 5\\right]",
      "rangeV": "\\left[-3,\\ 3\\right]",
      "gridOpacity": "0",
      "uSamples": "150",
      "vSamples": "90",
      "gridU": "0",
      "gridV": "0"
    },
    "2": {
      "type": "PARAMETRIC_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[10\\cos\\left(v\\right)+5,\\ u,\\ 1-10\\sin\\left(v\\right)\\right]",
      "rangeU": "\\left[-3,\\ 3\\right]",
      "rangeV": "\\left[2.6779,\\ \\pi\\right]",
      "gridOpacity": "0",
      "uSamples": "2",
      "vSamples": "14",
      "gridU": "0",
      "gridV": "0"
    },
    "3": {
      "type": "EXPLICIT_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(x,y)=0.5x-1.5",
      "rangeU": "\\left[-3.944,\\ 5\\right]",
      "rangeV": "\\left[-3,\\ 3\\right]",
      "gridOpacity": "0",
      "uSamples": "2",
      "vSamples": "2",
      "gridU": "0",
      "gridV": "0"
    },
    "4": {
      "type": "PARAMETRIC_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[u\\cos\\left(v\\right)+5,\\ 3,\\ 1-u\\sin\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 10\\right]",
      "rangeV": "\\left[2.6779,\\ \\pi\\right]",
      "gridOpacity": "0",
      "uSamples": "2",
      "vSamples": "14",
      "gridU": "0",
      "gridV": "0"
    },
    "5": {
      "type": "PARAMETRIC_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[u\\cos\\left(v\\right)+5,\\ -3,\\ 1-u\\sin\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 10\\right]",
      "rangeV": "\\left[2.6779,\\ \\pi\\right]",
      "gridOpacity": "0",
      "uSamples": "2",
      "vSamples": "14",
      "gridU": "0",
      "gridV": "0"
    },
    "6": {
      "type": "PARAMETRIC_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[2\\cos\\left(v\\right)\\sin\\left(u\\right)-2,\\ 2\\sin\\left(v\\right)\\sin\\left(u\\right),\\ 1-2\\cos\\left(u\\right)\\right]",
      "rangeU": "\\left[-\\frac{\\pi}{2},\\ 0\\right]",
      "rangeV": "\\left[0,\\ 2\\pi\\right]",
      "gridOpacity": "0",
      "uSamples": "12",
      "vSamples": "48",
      "gridU": "0",
      "gridV": "0"
    },
    "7": {
      "type": "PARAMETRIC_SURFACE",
      "color": "#f1c40f",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[\\cos\\left(v\\right)\\sin\\left(u\\right)+2,\\ \\sin\\left(v\\right)\\sin\\left(u\\right)+1,\\ 1-\\cos\\left(u\\right)\\right]",
      "rangeU": "\\left[-\\frac{\\pi}{2},\\ 0\\right]",
      "rangeV": "\\left[0,\\ 2\\pi\\right]",
      "gridOpacity": "0",
      "uSamples": "12",
      "vSamples": "48",
      "gridU": "0",
      "gridV": "0"
    },
    "camera": {
      "type": "CAMERA",
      "relativePosition": [
        -1.99,
        2.15,
        0.41
      ],
      "relativeLookAt": [
        -0.6,
        -0.35,
        -0.45
      ]
    },
    "axis-x": {
      "type": "AXIS",
      "visible": false
    },
    "axis-y": {
      "type": "AXIS",
      "visible": false
    },
    "axis-z": {
      "type": "AXIS",
      "visible": false
    },
    "grid-xy": {
      "type": "GRID",
      "visible": false
    },
    "m_tail": {
      "type": "PARAMETRIC_CURVE",
      "description": "Mouse tail",
      "color": "#808080",
      "size": "0",
      "width": "20",
      "expr": "_f(t)=\\left[\\cos\\left(2t\\right),\\ \\sin\\left(2t\\right),\\ 1.5t\\right]",
      "range": "\\left[0,\\ 2\\right]",
      "samples": "120"
    },
    "m_head": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Head (sphere)",
      "color": "#b0b0b0",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.8\\cos\\left(u\\right)\\sin\\left(v\\right),\\ 0.9\\sin\\left(u\\right)\\sin\\left(v\\right),\\ -2+0.8\\cos\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 2\\pi\\right]",
      "rangeV": "\\left[0,\\ \\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "40",
      "vSamples": "24",
      "gridU": "0",
      "gridV": "0"
    },
    "m_snout": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Snout (cone)",
      "color": "#b0b0b0",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.6\\cdot\\left(1-u\\right)\\cos\\left(v\\right),\\ 0.6+1.4\\cdot u,\\ -2+0.5\\cdot\\left(1-u\\right)\\sin\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 1\\right]",
      "rangeV": "\\left[0,\\ -2\\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "2",
      "vSamples": "32",
      "gridU": "0",
      "gridV": "0"
    },
    "m_earL": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Ear (pink disc), left",
      "color": "#ff8fb1",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.4\\sin\\left(v\\right)\\sin\\left(u\\right),0.1\\cos\\left(u\\right),0.4\\cos\\left(v\\right)\\sin\\left(u\\right)\\right]+\\matrixcol{-0.6}{0.3}{-1.2}",
      "rangeU": "\\left[0,\\ 1\\right]",
      "rangeV": "\\left[0,\\ 2\\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "0",
      "uSamples": "20",
      "vSamples": "30",
      "gridU": "0",
      "gridV": "0"
    },
    "m_1": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Ear (pink disc), right",
      "color": "#ff8fb1",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.4\\sin\\left(v\\right)\\sin\\left(u\\right),0.1\\cos\\left(u\\right),0.4\\cos\\left(v\\right)\\sin\\left(u\\right)\\right]+\\matrixcol{0.6}{0.3}{-1.2}",
      "rangeU": "\\left[0,\\ 1\\right]",
      "rangeV": "\\left[0,\\ 2\\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "20",
      "vSamples": "30",
      "gridU": "0",
      "gridV": "0"
    },
    "m_nose": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Nose (small pink sphere on the cone tip)",
      "color": "#ff8fb1",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.13\\cos\\left(u\\right)\\sin\\left(v\\right),\\ 2+0.13\\sin\\left(u\\right)\\sin\\left(v\\right),\\ -2+0.13\\cos\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 2\\pi\\right]",
      "rangeV": "\\left[0,\\ \\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "16",
      "vSamples": "10",
      "gridU": "0",
      "gridV": "0"
    },
    "m_2": {
      "type": "PARAMETRIC_SURFACE",
      "description": "eyeR",
      "color": "#e74c3c",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[0.3+0.1\\cos\\left(u\\right)\\sin\\left(v\\right),\\ 0.7+0.01\\sin\\left(u\\right)\\sin\\left(v\\right),\\ -1.6+0.07\\cos\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 2\\pi\\right]",
      "rangeV": "\\left[0,\\ \\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "16",
      "vSamples": "10",
      "gridU": "0",
      "gridV": "0"
    },
    "m_3": {
      "type": "PARAMETRIC_SURFACE",
      "description": "eyeL",
      "color": "#e74c3c",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[-0.3+0.1\\cos\\left(u\\right)\\sin\\left(v\\right),\\ 0.7+0.01\\sin\\left(u\\right)\\sin\\left(v\\right),\\ -1.6+0.07\\cos\\left(v\\right)\\right]",
      "rangeU": "\\left[0,\\ 2\\pi\\right]",
      "rangeV": "\\left[0,\\ \\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "16",
      "vSamples": "10",
      "gridU": "0",
      "gridV": "0"
    },
    "m_whiskers": {
      "type": "LINE",
      "description": "Whiskers, right",
      "color": "#404040",
      "size": "0",
      "width": "2",
      "coords": "list\\left(\\left[\\left[0.2,\\ 1.3,\\ -2.05\\right],\\ \\left[1.3,\\ 1.2,\\ w_k\\right]\\right],\\ k,\\ 3\\right)"
    },
    "m_whiskers2": {
      "type": "LINE",
      "description": "Whiskers, left",
      "color": "#404040",
      "size": "0",
      "width": "2",
      "coords": "list\\left(\\left[\\left[-0.2,\\ 1.3,\\ -2.05\\right],\\ \\left[-1.3,\\ 1.2,\\ w_k\\right]\\right],\\ k,\\ 3\\right)"
    },
    "m_tailtip": {
      "type": "PARAMETRIC_SURFACE",
      "description": "Tail tip (long cone)",
      "color": "#808080",
      "opacity": "1",
      "expr": "_f(u,v)=\\left[\\cos\\left(4\\right),\\ \\sin\\left(4\\right),\\ 3\\right]+u\\cdot\\left[0.61,-0.52,0.6\\right]+0.08\\cdot\\left(1-u\\right)\\cdot\\left(\\cos\\left(v\\right)\\cdot\\left[0.65,0.76,0\\right]+\\sin\\left(v\\right)\\cdot\\left[-0.45,0.39,0.8\\right]\\right)",
      "rangeU": "\\left[0,\\ 1\\right]",
      "rangeV": "\\left[0,\\ 2\\pi\\right]",
      "gridOpacity": "0",
      "gridWidth": "1",
      "uSamples": "2",
      "vSamples": "24",
      "gridU": "0",
      "gridV": "0",
      "shaded": false
    }
  },
  "folders": {
    "mainFolder": {
      "transformMatrix": "R",
      "transformShift": "\\left[-3,-2,-1\\right]",
      "description": "Cheese"
    },
    "tailFolder": {
      "description": "Mouse tail",
      "isCollapsed": true,
      "transformMatrix": "R",
      "transformShift": "R\\cdot\\left[-2,0,-1\\right]+\\left[-3,-2,-1\\right]"
    },
    "headFolder": {
      "description": "Mouse head",
      "isCollapsed": true,
      "transformMatrix": "R",
      "transformShift": "R\\cdot\\left[-2,3,0.8\\right]+\\left[-3,-2,-1\\right]"
    }
  },
  "mathSymbols": {
    "8": {
      "type": "VARIABLE_SLIDER",
      "name": "a",
      "min": "0",
      "max": "2\\pi",
      "isAnimating": true,
      "speedMultiplier": 0.25
    },
    "9": {
      "type": "VARIABLE",
      "name": "R",
      "value": "\\matrix{\\cos\\left(a\\right)}{-\\sin\\left(a\\right)}{0}{\\sin\\left(a\\right)}{\\cos\\left(a\\right)}{0}{0}{0}{1}"
    },
    "m_5": {
      "type": "VARIABLE",
      "name": "w",
      "value": "\\left[-2.4,-2.2,-2\\right]"
    }
  },
  "sliderValues": {
    "8": 0
  }
}
