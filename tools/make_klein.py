#!/usr/bin/env python3
"""demos/klein_bottle.math3d.json: a square rolls into a cylinder (t 0..1), then turns into the classic Klein bottle
(the neck goes through the wall of the body), t 1..3. The bottle is a tube along a piriform axis; the section is turned
over by half a revolution (hh), so the two ends are glued with a flip.
The four stages of the bending run with their own smoothstep windows of q = (t-1)/2 (found by a search that keeps the
tube from collapsing flat in the middle of the animation, see BUILD.md v30):
 bx  axis, horizontal part    q .35..0.77      bz  axis, vertical part     q .44..0.85
 tt  turning over of section  q .41..0.73      rh  tube radius modulation  q .17..0.50"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_lib import *

SM = lambda x: 'sm\\left(%s\\right)' % x
sym, order = {}, []
def add(key, obj): sym[key] = obj; order.append(key)
add('s_t', slider('t', 0, 3, 'Stage: 0..1 roll the square into a cylinder, 1..3 bend it into the Klein bottle', True, 0.25, delay=3))
add('f_sm', var('sm\\left(x\\right)', '\\min\\left(\\max\\left(x,\\ 0\\right),\\ 1\\right)^{2}\\cdot \\left(3-2\\cdot \\min\\left(\\max\\left(x,\\ 0\\right),\\ 1\\right)\\right)', 'Smooth step 0..1'))
add('v_q', var('qq', '\\min\\left(\\max\\left(\\frac{t-1}{2},\\ 0\\right),\\ 1\\right)', 'Bending progress 0..1'))
add('v_a', var('kA', '\\max\\left(\\min\\left(t,\\ 1\\right),\\ 0.001\\right)', 'Curvature of the roll (1 = closed tube)'))
add('v_bx', var('bx', SM('\\frac{qq-0.35}{0.42}'), 'Bending of the axis (horizontal part)'))
add('v_bz', var('bz', SM('\\frac{qq-0.44}{0.41}'), 'Bending of the axis (vertical part)'))
add('v_tt', var('tt', SM('\\frac{qq-0.41}{0.32}'), 'Turning over of the tube section'))
add('v_rh', var('rh', SM('\\frac{qq-0.17}{0.33}'), 'Modulation of the tube radius'))
add('f_r', var('rr\\left(m\\right)', '1+rh\\cdot \\left(0.3\\cdot \\sin\\left(2\\cdot m\\right)-0.5\\cdot \\cos\\left(m\\right)\\right)', 'Tube radius; the sine term rounds the bottom rim (m = v + pi)'))
add('f_h', var('hh\\left(m\\right)', 'tt\\cdot \\left(m-\\frac{\\sin\\left(2\\cdot m\\right)}{2}\\right)', 'Turn of the tube section about the vertical axis, 0..pi; constant after m = pi'))
# a, b: the point of the rolled section (depends on u only); r, h: radius and turn at this place of the tube (depend on v only)
add('f_K', var('Sk\\left(a,b,v,r,h\\right)',
    '\\matrixcol{-bx\\cdot 1.5\\cdot \\cos\\left(v\\right)\\cdot \\left(1-\\sin\\left(v\\right)\\right)-a\\cdot r\\cdot \\cos\\left(h\\right)}'
    '{b\\cdot r}'
    '{-\\left(1-bz\\right)\\cdot v-bz\\cdot 4\\cdot \\sin\\left(v\\right)-a\\cdot r\\cdot \\sin\\left(h\\right)}',
    'Point of the tube: the axis (a piriform curve) plus the section (a, b) of radius r turned by the angle h. cos(v+pi) = -cos v, sin(v+pi) = -sin v'))
add('f_S', var('Sf\\left(u,v\\right)',
    'Sk\\left(\\frac{\\sin\\left(kA\\cdot u\\right)}{kA},\\ 1+\\frac{\\cos\\left(kA\\cdot u\\right)-1}{kA},\\ v,\\ rr\\left(v+\\pi\\right),\\ hh\\left(\\min\\left(v+\\pi,\\ \\pi\\right)\\right)\\right)',
    'Point of the folded square for the flat coordinates (u, v), both from -pi to pi'))
gfx = {"sq": {"type": "PARAMETRIC_SURFACE", "description": "The square [-pi, pi] x [-pi, pi], rolled and bent", "color": "#f1c40f", "opacity": "0.6",
              "expr": "_f(u,v)=Sf\\left(u,v\\right)", "rangeU": "\\left[-\\pi,\\ \\pi\\right]", "rangeV": "\\left[-\\pi,\\ \\pi\\right]",
              "uSamples": "24", "vSamples": "64", "gridU": "8", "gridV": "28", "gridWidth": "1"}}
us = [('-\\frac{\\pi}{2}', '#f59e0b'), ('0', '#16a34a'), ('\\frac{\\pi}{2}', '#2563eb')]
ids = glued_edge_points(gfx, us)
gfx['camera'] = camera([-2, -14, 4], [0, 0, 0]); hidden_axes(gfx)
save(sys.argv[1] if len(sys.argv) > 1 else 'demos/klein_bottle.math3d.json',
     'Klein bottle: a square rolls into a tube and the neck goes through the wall (slider t)',
     'A square folds into the classic Klein bottle; dots along the two glued edges show how they meet (big dots: edge v = pi, small: v = -pi; the edge is glued with a flip)',
     sym, order, gfx, ['sq'] + ids, {"s_t": 0})
