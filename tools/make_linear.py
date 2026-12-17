#!/usr/bin/env python3
"""demos/linear_transform.math3d.json: a linear map M (3x3) applied to the unit sphere.
The slider t blends the identity into M (Mt = (1-t) I + t M), the sphere becomes an ellipsoid.
Eigen directions (warm colours, thin lines) stay on their lines; singular directions (cool colours, thick) are the
ellipsoid axes. Uses eigvals / eigvalsim / eigvecs / svdvals / svdU / svdV (utils/mathjs/linalg.js).
Index base 0 is stored in the scene (metadata.indexBase)."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_lib import *

sym, order = {}, []
def add(key, obj): sym[key] = obj; order.append(key)
cl = lambda P, k: 'cl\\left(%s,%d\\right)' % (P, k)
add('s_t', slider('t', 0, 1, 'Blend: t = 0 is the identity (a sphere), t = 1 is the matrix M', True, 0.4, delay=1.5, ping_pong=True))
M = [1.5, 0.9, 0.3, 0, 1, 0.8, 0, 0, 0.5]
for key, nm, what in (('b_kub', 'kub', 'a cube'), ('b_cyl', 'cyl', 'a cylinder')):
    add(key, {"type": "BOOLEAN_VARIABLE", "name": nm, "value": False, "description": 'Switch: on shows %s transformed by the same matrix' % what})
add('v_M', var('Mm', '\\matrix' + ''.join('{%s}' % x for x in M), 'The matrix M (edit the numbers). With complex eigenvalues the eigen lines are hidden'))
add('v_Mt', var('Mt', '\\left(1-t\\right)\\cdot identity\\left(3\\right)+t\\cdot Mm', 'Current matrix: from the identity to M'))
add('v_Ms', var('Ms', '\\left(1-\\max\\left(t,\\ 0.003\\right)\\right)\\cdot identity\\left(3\\right)+\\max\\left(t,\\ 0.003\\right)\\cdot Mm', 'Same as Mt but never exactly the identity: for the identity every direction is singular, and the axes would jump when t leaves 0'))
add('f_cl', var('cl\\left(P,k\\right)', '\\matrixcol{P_{0,k}}{P_{1,k}}{P_{2,k}}', 'Column k (0, 1, 2) of the matrix P as a vector'))
add('v_lr', var('lamR', 'eigvals\\left(Mm\\right)', 'Real parts of the eigenvalues of M, by decreasing modulus'))
add('v_li', var('lamI', 'eigvalsim\\left(Mm\\right)', 'Imaginary parts of the eigenvalues (0: a real eigenvalue)'))
add('v_ev', var('EV', 'eigvecs\\left(Mm\\right)', 'Eigenvectors of M: unit columns in the order of lamR; NaN for complex ones'))
add('v_sg', var('sgm', 'svdvals\\left(Ms\\right)', 'Singular values of the current matrix = semi-axes of the ellipsoid'))
add('v_su', var('SU', 'svdU\\left(Ms\\right)', 'Left singular vectors (columns): directions of the ellipsoid axes'))
add('v_sv', var('SV', 'svdV\\left(Ms\\right)', 'Right singular vectors (columns): the points of the sphere that go to the axes'))
add('f_sp', var('Sph\\left(u,v\\right)', '\\matrixcol{\\cos\\left(v\\right)\\cdot \\cos\\left(u\\right)}{\\cos\\left(v\\right)\\cdot \\sin\\left(u\\right)}{\\sin\\left(v\\right)}', 'Point of the unit sphere'))

ER = ['#e11d48', '#f59e0b', '#a21caf']       # eigen: warm
SR = ['#2563eb', '#0d9488', '#1e3a8a']       # singular: cool
ok = lambda k: 'andf\\left(\\operatorname{abs}\\left(lamI_{%d}\\right)<0.000001,\\ \\operatorname{abs}\\left(EV_{0,%d}\\right)\\geq 0\\right)' % (k, k)
gfx = {}
gfx['ghost'] = {"type": "PARAMETRIC_SURFACE", "description": "The unit sphere (before the map)", "color": "#94a3b8", "opacity": "0.12",
                "expr": "_f(u,v)=Sph\\left(u,v\\right)", "rangeU": "\\left[-\\pi,\\ \\pi\\right]", "rangeV": "\\left[-\\frac{\\pi}{2},\\ \\frac{\\pi}{2}\\right]",
                "uSamples": "36", "vSamples": "18", "gridU": "0", "gridV": "0"}
gfx['ell'] = {"type": "PARAMETRIC_SURFACE", "description": "The image of the sphere: the ellipsoid Mt applied to the sphere", "color": "#60a5fa", "opacity": "0.5",
              "expr": "_f(u,v)=Mt\\cdot Sph\\left(u,v\\right)", "rangeU": "\\left[-\\pi,\\ \\pi\\right]", "rangeV": "\\left[-\\frac{\\pi}{2},\\ \\frac{\\pi}{2}\\right]",
              "uSamples": "48", "vSamples": "24", "gridU": "16", "gridV": "8", "gridWidth": "1"}
ids = ['ghost', 'ell']
for k in range(3):
    gfx['el%d' % k] = {"type": "LINE", "description": "Eigen line %d: the direction that M only stretches by the eigenvalue lamR[%d]" % (k, k), "color": ER[k], "width": "3",
                       "coords": "\\left[-2.6\\cdot %s,\\ 2.6\\cdot %s\\right]" % (cl('EV', k), cl('EV', k)),
                       "useCalculatedVisibility": True, "calculatedVisibility": ok(k)}
    gfx['ep%d' % k] = {"type": "POINT", "description": "Eigenvector +-v on the sphere (before the map)", "color": ER[k], "size": "5",
                       "coords": "list\\left(\\left(2\\cdot q-1\\right)\\cdot %s,\\ q,\\ 2\\right)" % cl('EV', k),
                       "useCalculatedVisibility": True, "calculatedVisibility": ok(k)}
    gfx['em%d' % k] = {"type": "POINT", "description": "The same points after the map: they stay on the eigen line, stretched by the eigenvalue", "color": ER[k], "size": "11",
                       "coords": "list\\left(\\left(2\\cdot q-1\\right)\\cdot Mt\\cdot %s,\\ q,\\ 2\\right)" % cl('EV', k),
                       "useCalculatedVisibility": True, "calculatedVisibility": ok(k)}
    ids += ['el%d' % k, 'ep%d' % k, 'em%d' % k]
for k in range(3):
    gfx['sl%d' % k] = {"type": "LINE", "description": "Axis %d of the ellipsoid: the direction of the left singular vector, half-length = the singular value" % k, "color": SR[k], "width": "6",
                       "coords": "\\left[-sgm_{%d}\\cdot %s,\\ sgm_{%d}\\cdot %s\\right]" % (k, cl('SU', k), k, cl('SU', k))}
    gfx['sp%d' % k] = {"type": "POINT", "description": "Right singular vector +-v on the sphere: it goes to the end of the ellipsoid axis", "color": SR[k], "size": "11",
                       "coords": "list\\left(\\left(2\\cdot q-1\\right)\\cdot Mt\\cdot %s,\\ q,\\ 2\\right)" % cl('SV', k)}
    ids += ['sl%d' % k, 'sp%d' % k]
RNG = lambda a, b: "\\left[%s,\\ %s\\right]" % (a, b)
def face(key, desc, color, e, ru, rv, gu='3', gv='3', sw='kub'):
    gfx[key] = dict({"type": "PARAMETRIC_SURFACE", "description": desc, "color": color, "opacity": "0.35", "expr": "_f(u,v)=Mt\\cdot \\matrixcol" + e,
                     "rangeU": ru, "rangeV": rv, "uSamples": "8", "vSamples": "8", "gridU": gu, "gridV": gv, "gridWidth": "1"}, useCalculatedVisibility=True, calculatedVisibility=sw)
    ids.append(key)
m1 = RNG("-0.8", "0.8")
for n, e in (('x+', '{0.8}{u}{v}'), ('x-', '{-0.8}{u}{v}'), ('y+', '{u}{0.8}{v}'), ('y-', '{u}{-0.8}{v}'), ('z+', '{u}{v}{0.8}'), ('z-', '{u}{v}{-0.8}')):
    face('cube' + n, 'Face %s of the cube [-0.8, 0.8]^3 after the map' % n, '#f97316', e, m1, m1, '4', '4')
face('cylS', 'Side of the cylinder (radius 0.6, height from -1 to 1) after the map', '#22c55e', '{0.6\\cdot \\cos\\left(u\\right)}{0.6\\cdot \\sin\\left(u\\right)}{v}',
     RNG("-\\pi", "\\pi"), RNG("-1", "1"), '12', '4', sw='cyl')
gfx['cylS']['uSamples'] = '40'
for n, z in (('+', '1'), ('-', '-1')):
    face('cylC' + n, 'Cap %s of the cylinder after the map' % n, '#22c55e', '{v\\cdot \\cos\\left(u\\right)}{v\\cdot \\sin\\left(u\\right)}{%s}' % z,
         RNG("-\\pi", "\\pi"), RNG("0", "0.6"), '12', '2', sw='cyl')
    gfx['cylC' + n]['uSamples'] = '40'
for a, c in (('x', 'x'), ('y', 'y'), ('z', 'z')):
    gfx['axis-' + a] = {"type": "AXIS", "label": a, "axis": a, "min": "-3", "max": "3", "scale": "1", "color": "#808080", "labelVisible": True, "ticksVisible": False, "size": "2", "width": "1"}
gfx['camera'] = camera([5.5, -6.5, 4.2], [0, 0, 0.3])
gfx['grid-xy'] = {"type": "GRID", "visible": False}
out = sys.argv[1] if len(sys.argv) > 1 else 'demos/linear_transform.math3d.json'
save(out, 'Linear map 3x3: eigenvectors (warm) and singular vectors (cool) of the sphere -> ellipsoid map',
     'The unit sphere goes to an ellipsoid. Warm lines: eigenvectors (they keep their direction). Cool thick lines: the ellipsoid axes (left singular vectors, lengths = singular values). Edit the matrix Mm.',
     sym, order, gfx, ids, {"s_t": 0})
d = json.load(open(out, encoding='utf8')); d['dehydrated']['metadata']['indexBase'] = 0
json.dump(d, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
