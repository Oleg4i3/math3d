"""Small helpers for the scene generators (tools/make_*.py): they write demos/*.math3d.json."""
import json

def var(name, value, desc): return {"type": "VARIABLE", "name": name, "value": value, "description": desc}

def slider(name, lo, hi, desc, anim=False, speed=None, delay=None, ping_pong=None):
    d = {"type": "VARIABLE_SLIDER", "name": name, "min": str(lo), "max": str(hi), "description": desc}
    if anim: d["isAnimating"] = True
    if speed: d["speedMultiplier"] = speed
    if delay: d["endDelay"] = delay          # pause at the end of the run, s
    if ping_pong: d["pingPong"] = True       # back and forth
    return d

def pt(u, v): return "Sf\\left(%s,\\ %s\\right)" % (u, v)

def glued_edge_points(gfx, us, v_big="\\pi", v_small="-\\pi"):
    """Two glued edges carry points of the same colours along u: big dots on one edge, small dots on the other.
    When the edges meet, the small dot sits inside the big one (same colour = glued without a flip)."""
    for i, (u, col) in enumerate(us):
        gfx['a%d' % i] = {"type": "POINT", "description": "Edge v = pi, point %d of %d" % (i + 1, len(us)), "color": col, "coords": pt(u, v_big), "size": "20"}
    for i, (u, col) in enumerate(us):
        gfx['b%d' % i] = {"type": "POINT", "description": "Edge v = -pi, point %d of %d, same colour as above" % (i + 1, len(us)), "color": col, "coords": pt(u, v_small), "size": "9"}
    return ['a%d' % i for i in range(len(us))] + ['b%d' % i for i in range(len(us))]

def hidden_axes(gfx):
    for k in ('axis-x', 'axis-y', 'axis-z'): gfx[k] = {"type": "AXIS", "visible": False}
    gfx['grid-xy'] = {"type": "GRID", "visible": False}

def camera(pos, look):
    f = lambda p: "\\left[%s\\right]" % ",\\ ".join(str(x) for x in p)
    return {"type": "CAMERA", "computedPosition": f(pos), "computedLookAt": f(look), "useComputed": True}

def save(path, title, folder_desc, sym, order, gfx, graphic_ids, slider_values):
    scene = {"format": "math3d-scene", "version": 1, "dehydrated": {
        "metadata": {"title": title, "versionAtCreation": "1.3.0"},
        "sortableTree": {"root": ["mainFolder"], "mainFolder": order + graphic_ids},
        "mathGraphics": gfx, "folders": {"mainFolder": {"description": folder_desc}},
        "mathSymbols": sym, "sliderValues": slider_values}}
    json.dump(scene, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('written', path)
