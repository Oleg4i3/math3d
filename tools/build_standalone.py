#!/usr/bin/env python3
"""Assemble the standalone math3d.html from client/build and tools/template.html (head scripts, MathQuill, fonts stay in the template)."""
import glob, os, sys, re
HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, '..', 'client', 'build', 'static')
def rd(p): return open(p, encoding='utf8').read()
def js(p): return rd(p).replace('</script', '<\\/script')
def one(pattern):
    f = glob.glob(os.path.join(BUILD, pattern))
    assert len(f) == 1, (pattern, f)
    return f[0]
t = rd(os.path.join(HERE, 'template.html'))
parts = {
    '/*M3D:RUNTIME*/': js(one('js/runtime-main.*.js')),
    '/*M3D:VENDOR*/': js(one('js/2.*.chunk.js')),
    '/*M3D:APP*/': js(one('js/main.*.chunk.js')),
    '/*M3D:ANTD_CSS*/': rd(one('css/2.*.chunk.css')),
}
for k, v in parts.items():
    assert t.count(k) == 1, k
    t = t.replace(k, v)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'dist', 'math3d.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf8').write(t)
print('written', out, len(t))
