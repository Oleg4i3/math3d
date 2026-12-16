#!/usr/bin/env python3
"""demos/torus_fold.math3d.json: a square rolls into a cylinder (t 0..1) and bends into a torus (t 1..2)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_lib import *

sym, order = {}, []
def add(key, obj): sym[key] = obj; order.append(key)
add('s_t', slider('t', 0, 2, 'Stage: 0..1 roll the square into a cylinder, 1..2 bend the cylinder into a torus', True, 0.25, delay=3))
add('v_p', var('pp', '\\min\\left(t,\\ 1\\right)', 'Rolling progress 0..1'))
add('v_q', var('qq', '\\max\\left(t-1,\\ 0\\right)', 'Bending progress 0..1'))
add('v_a', var('kA', '\\max\\left(pp,\\ 0.001\\right)', 'Curvature of the roll (1 = closed circle of radius 1)'))
add('v_b', var('kB', '\\frac{\\max\\left(qq,\\ 0.001\\right)}{2}', 'Curvature of the bend (1/2 = closed circle of radius 2)'))
add('v_R', var('RR', '\\frac{1}{kB}', 'Radius of the bend'))
add('f_S', var('Sf\\left(u,v\\right)',
    '\\matrixcol{-RR+\\left(RR+\\frac{\\sin\\left(kA\\cdot u\\right)}{kA}\\right)\\cdot \\cos\\left(kB\\cdot v\\cdot \\left(1+qq\\right)\\right)}'
    '{\\left(RR+\\frac{\\sin\\left(kA\\cdot u\\right)}{kA}\\right)\\cdot \\sin\\left(kB\\cdot v\\cdot \\left(1+qq\\right)\\right)}'
    '{\\frac{1-\\cos\\left(kA\\cdot u\\right)}{kA}}',
    'Point of the folded square for the flat coordinates (u, v), both from -pi to pi: u rolls into the tube, v bends along the big circle (the strip is stretched 1..2 times while bending)'))
gfx = {"sq": {"type": "PARAMETRIC_SURFACE", "description": "The square [-pi, pi] x [-pi, pi], rolled and bent", "color": "#f1c40f", "opacity": "0.8",
              "expr": "_f(u,v)=Sf\\left(u,v\\right)", "rangeU": "\\left[-\\pi,\\ \\pi\\right]", "rangeV": "\\left[-\\pi,\\ \\pi\\right]",
              "uSamples": "44", "vSamples": "56", "gridU": "16", "gridV": "16", "gridWidth": "1"}}
us = [('-\\pi', '#e11d48'), ('-\\frac{\\pi}{2}', '#f59e0b'), ('0', '#16a34a'), ('\\frac{\\pi}{2}', '#2563eb'), ('\\pi', '#7c3aed')]
ids = glued_edge_points(gfx, us)
gfx['camera'] = camera([-1, -7.5, 7.5], [-0.3, 0, 0.8]); hidden_axes(gfx)
save(sys.argv[1] if len(sys.argv) > 1 else 'demos/torus_fold.math3d.json',
     'Torus: a square rolls into a tube and bends (slider t); dots mark the glued edges',
     'A square folds into a torus; dots along the two glued edges show how they meet (big dots: edge v = pi, small: v = -pi)',
     sym, order, gfx, ['sq'] + ids, {"s_t": 0})
