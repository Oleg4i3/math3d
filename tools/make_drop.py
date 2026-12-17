#!/usr/bin/env python3
"""demos/drop_split.math3d.json: a drop that divides into two (Cassini ovals rotated about the z axis).
Foci at (0,0,+-d); the surface is |P-F1| |P-F2| = 1.  r^2 = sqrt(1 + 4 d^2 z^2) - z^2 - d^2.
d = 0: a sphere of radius 1; d = 1: the pinching moment; d > 1: two separate drops."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_lib import *
sym, order = {}, []
def add(k, o): sym[k] = o; order.append(k)
add('s_d', slider('d', 0, 1.6, 'Distance between the two centres: 0 is one round drop, 1 is the moment of splitting, more: two drops', True, 0.25, delay=1, ping_pong=True))
add('v_zm', var('zm', '\\sqrt{d^{2}+1}', 'Half-height of the drop'))
add('f_s', var('ss\\left(z\\right)', '\\sqrt{1+4\\cdot d^{2}\\cdot z^{2}}-z^{2}-d^{2}', 'Squared radius of the drop at the height z: the product of the distances to the two centres (0,0,d), (0,0,-d) equals 1'))
add('f_r', var('rr\\left(z\\right)', 'if\\left(ss\\left(z\\right)\\geq 0,\\ \\sqrt{ss\\left(z\\right)},\\ NaN\\right)', 'Radius of the drop (no surface where the squared radius is negative: the gap between the drops)'))
add('f_S', var('Sf\\left(u,v\\right)', '\\matrixcol{rr\\left(zm\\cdot \\sin\\left(v\\right)\\right)\\cdot \\cos\\left(u\\right)}{rr\\left(zm\\cdot \\sin\\left(v\\right)\\right)\\cdot \\sin\\left(u\\right)}{zm\\cdot \\sin\\left(v\\right)}', 'Surface of revolution: u is the angle around the axis, v sets the height'))
gfx = {"drop": {"type": "PARAMETRIC_SURFACE", "description": "The drop (Cassini oval turned around the vertical axis)", "color": "#38bdf8", "opacity": "0.75",
                "expr": "_f(u,v)=Sf\\left(u,v\\right)", "rangeU": "\\left[-\\pi,\\ \\pi\\right]", "rangeV": "\\left[-\\frac{\\pi}{2},\\ \\frac{\\pi}{2}\\right]",
                "uSamples": "48", "vSamples": "120", "gridU": "12", "gridV": "0"}}
for i, s in enumerate(('d', '-d')):
    gfx['c%d' % i] = {"type": "POINT", "description": "A centre of the drop (the two centres move apart)", "color": "#ef4444", "size": "12", "coords": "\\left[0,\\ 0,\\ %s\\right]" % s}
gfx['camera'] = camera([-2, -4.6, 1.8], [0, 0, 0]); hidden_axes(gfx)
save(sys.argv[1] if len(sys.argv) > 1 else 'demos/drop_split.math3d.json', 'A drop that divides into two (slider d)',
     'Two centres move apart (red points). The surface where the product of the distances to them equals 1 is one drop, then a drop with a neck, then two drops.',
     sym, order, gfx, ['drop', 'c0', 'c1'], {"s_d": 0})
