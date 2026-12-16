#!/usr/bin/env python3
"""Adds / replaces scenes in the Examples list that is embedded in tools/template.html.
usage: embed_examples.py scene.json [scene2.json ...]   (the title in the list is taken from metadata.title)"""
import json, os, re, sys
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'template.html')
B, E = '<!--M3D_EXAMPLES_BEGIN--><script>window.__M3D_EXAMPLES=', ';</script><!--M3D_EXAMPLES_END-->'
s = open(T, encoding='utf8').read()
i = s.index(B); j = s.index(E, i)
items = json.loads(s[i + len(B):j])
for f in sys.argv[1:]:
    sc = json.load(open(f, encoding='utf8'))
    h = sc.get('dehydrated', sc)
    name = os.path.basename(f)
    entry = {'file': name, 'title': h.get('metadata', {}).get('title', name), 'description': '', 'scene': sc}
    for k, it in enumerate(items):
        if it['file'] == name: items[k] = entry; break
    else: items.append(entry)
    print('embedded', name)
s = s[:i + len(B)] + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + s[j:]
open(T, 'w', encoding='utf8').write(s)
