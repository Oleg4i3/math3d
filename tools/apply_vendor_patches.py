#!/usr/bin/env python3
"""Apply fork patches to node_modules (idempotent): threestrap renderer factory, mathbox loader/strip normals/select cache."""
import re, sys, os, json
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'node_modules')
MB = os.path.join(ROOT, 'mathbox', 'build', 'esm')
TS = os.path.join(ROOT, 'threestrap', 'src')

def edit(path, pairs, marker):
    s = open(path, encoding='utf8').read()
    if marker in s:
        print('already patched:', os.path.relpath(path, ROOT)); return
    for old, new in pairs:
        if s.count(old) != 1:
            raise SystemExit(f'anchor not unique/found in {path}: {old[:60]!r} (x{s.count(old)})')
        s = s.replace(old, new)
    open(path, 'w', encoding='utf8').write(s + ('' if s.endswith('\n') else '\n'))
    print('patched:', os.path.relpath(path, ROOT))

# 1. threestrap: WebGL2 renderer factory (window.__m3dGL2 set by head script), fall back to WebGL1
edit(os.path.join(TS, 'core', 'renderer.js'), [
    ('import { WebGL1Renderer } from "three";',
     'import { WebGL1Renderer, WebGLRenderer } from "three";\n'
     '// m3d-fork: WebGL2 renderer when the head script requested it, WebGL1 otherwise\n'
     'function m3dRendererFactory(params) {\n'
     '  if (typeof window !== "undefined" && window.__m3dGL2) {\n'
     '    try {\n'
     '      return new WebGLRenderer(params);\n'
     '    } catch (e) {\n'
     '      console.warn("WebGL2 renderer failed, using WebGL1:", e && e.message);\n'
     '    }\n'
     '  }\n'
     '  return new WebGL1Renderer(params);\n'
     '}'),
    ('klass: WebGL1Renderer,', 'klass: m3dRendererFactory,'),
], 'm3dRendererFactory')

# 2. mathbox splash: show the loader only until the first load finishes
edit(os.path.join(MB, 'splash.js'), [
    ('        if (visible) {\n            this.loader.classList.remove("mathbox-exit");',
     '        if (visible && !this.shownOnce) {\n            this.loader.classList.remove("mathbox-exit");'),
    ('        else {\n            this.loader.classList.add("mathbox-exit");',
     '        else {\n            this.shownOnce = true;\n            this.loader.classList.add("mathbox-exit");'),
], 'shownOnce')

# 3. strip primitive: optional per-vertex normals
edit(os.path.join(MB, 'primitives', 'types', 'draw', 'strip.js'), [
    ('            { to: "geometry.colors", trait: "source" },\n            { to: "mesh.map", trait: "source" },',
     '            { to: "geometry.colors", trait: "source" },\n            { to: "mesh.normals", trait: "source" },\n            { to: "mesh.map", trait: "source" },'),
    ('                color,\n                material: faceMaterial,\n            });\n            objects.push(this.strip);',
     '                color,\n                material: faceMaterial,\n'
     '                normal: this.bind.normals != null\n'
     '                    ? (() => {\n'
     '                        const n = this._shaders.shader();\n'
     '                        this.bind.normals.sourceShader(n);\n'
     '                        return this._helpers.shade.normal(n);\n'
     '                    })()\n'
     '                    : undefined,\n'
     '            });\n            objects.push(this.strip);'),
], 'mesh.normals')

# 4. strip mesh: smooth normal shader when normals are supplied
edit(os.path.join(MB, 'render', 'meshes', 'strip.js'), [
    ('        const { position, color, mask, map, combine, linear, stpq } = options;',
     '        const { position, color, mask, map, combine, linear, stpq, normal } = options;'),
    ('        if (material) {\n            v.pipe("strip.position.normal", this.uniforms);\n        }',
     '        if (material) {\n            if (normal) {\n                v.require(normal);\n                v.pipe("strip.position.normal.smooth", this.uniforms);\n            }\n            else {\n                v.pipe("strip.position.normal", this.uniforms);\n            }\n        }'),
], 'strip.position.normal.smooth')

# 5. smooth shader chunk (text taken from the previous fork build) and its registration
SM = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'strip.position.normal.smooth.glsl')
glsl = open(SM, encoding='utf8').read()
target = os.path.join(MB, 'shaders', 'glsl', 'strip.position.normal.smooth.js')
if not os.path.exists(target):
    open(target, 'w', encoding='utf8').write('export default /* glsl */ `' + glsl.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${') + '`;\n')
    print('created:', os.path.relpath(target, ROOT))
edit(os.path.join(MB, 'shaders', 'index.js'), [
    ('import strippositionnormal from "./glsl/strip.position.normal";',
     'import strippositionnormal from "./glsl/strip.position.normal";\nimport strippositionnormalsmooth from "./glsl/strip.position.normal.smooth";'),
    ('    "strip.position.normal": strippositionnormal,',
     '    "strip.position.normal": strippositionnormal,\n    "strip.position.normal.smooth": strippositionnormalsmooth,'),
], 'strippositionnormalsmooth')

# 6. model.select cache (invalidated through window.__mbv on add/remove/id|class change)
edit(os.path.join(MB, 'model', 'model.js'), [
    ('        const update = (event, node, init) => {\n',
     '        const update = (event, node, init) => {\n            window.__mbv = (window.__mbv | 0) + 1;\n'),
    ('        this.root.on("add", add);\n        this.root.on("remove", remove);',
     '        this.root.on("add", (event) => {\n            window.__mbv = (window.__mbv | 0) + 1;\n            return add(event);\n        });\n        this.root.on("remove", (event) => {\n            window.__mbv = (window.__mbv | 0) + 1;\n            return remove(event);\n        });'),
    ('    select(query, context) {\n        return selectAll(query, context || this.getRoot());\n    }',
     '    select(query, context) {\n'
     '        // m3d-fork: memoize selections per scope node until the node tree changes\n'
     '        const v = window.__mbv | 0;\n'
     '        const owner = context ? (context.length === 1 ? context[0] : null) : this;\n'
     '        if (owner && typeof query === "string" && !window.__m3dNoSelCache) {\n'
     '            let c = owner.__sc;\n'
     '            if (!c || c.v !== v) {\n'
     '                c = owner.__sc = { v, m: {} };\n'
     '            }\n'
     '            let h = c.m[query];\n'
     '            if (!h) {\n'
     '                h = c.m[query] = selectAll(query, context || this.getRoot());\n'
     '            }\n'
     '            return Array.isArray(h) ? h.slice() : h;\n'
     '        }\n'
     '        return selectAll(query, context || this.getRoot());\n'
     '    }'),
], '__m3dNoSelCache')

# 5. mathjs: rawArgs functions (if, sub_, at_, list) inside user functions used to get a full copy of the scope on every call;
#    a prototype-chained child scope has the same lookups and costs O(#arguments)
MJ = os.path.join(ROOT, 'mathjs', 'lib', 'expression', 'node')
edit(os.path.join(MJ, 'FunctionNode.js'), [
    ("return 'extend(extend({}, scope), {' + join(jsArgs, ', ') + '})';",
     "return 'extend(Object.create(scope), {' + join(jsArgs, ', ') + '})'; // m3d-fork: scopeChain"),
], 'm3d-fork: scopeChain')

print('done')

# 6. faster start: add 64 renderables per frame (was 2), do not dump the scene tree to the console
edit(os.path.join(MB, 'index.js'), [
    ('warmup: 2,\n', 'warmup: 64,\n'),
    ('inspect: true,\n', 'inspect: false,\n'),
], 'warmup: 64')

# 7. arrowheads: aim the cone along the chord it covers, not along the last tiny segment (thick curves)
edit(os.path.join(MB, 'shaders', 'glsl', 'arrow.position.js'), [
    ('  mat4 matrix = getArrowMatrix(left, right, middle, start);\n',
     '  // fork: find the point of the curve one cone length behind the tip\n'
     '  if (abs(attach.x) == 1.0) {\n'
     '    mat4 probe = getArrowMatrix(left, right, middle, start);\n'
     '    float range = length(probe[2].xyz);\n'
     '    float lo = 0.0, hi = 1.0;\n'
     '    for (int i = 0; i < 12; i++) {\n'
     '      float x = clamp(p.x + attach.x * hi, 0.0, geometryClip.x - 1.0);\n'
     '      if (length(getPosition(vec4(x, p.yzw), 0.0) - right) >= range) break;\n'
     '      lo = hi; hi *= 2.0;\n'
     '    }\n'
     '    for (int i = 0; i < 8; i++) {\n'
     '      float mid = 0.5 * (lo + hi);\n'
     '      float x = clamp(p.x + attach.x * mid, 0.0, geometryClip.x - 1.0);\n'
     '      vec3 q = getPosition(vec4(x, p.yzw), 0.0);\n'
     '      if (length(q - right) < range) { lo = mid; } else { hi = mid; }\n'
     '    }\n'
     '    vec3 far = getPosition(vec4(clamp(p.x + attach.x * hi, 0.0, geometryClip.x - 1.0), p.yzw), 0.0);\n'
     '    if (length(far - right) > 0.0) left = far;\n'
     '  }\n'
     '  mat4 matrix = getArrowMatrix(left, right, middle, start);\n'),
], 'one cone length behind')

# 8. shading: the single light is fixed in world space and ambient was 5%, so everything turned away from it
#    went almost black. Add a weak fill light from the camera and a higher ambient term.
edit(os.path.join(MB, 'shaders', 'glsl', 'mesh.fragment.shaded.js'), [
    ('return vec4(color * (diffuse * .9 + .05) + .25 * color2 * specular, rgba.a);',
     '// fork: key light + fill light from the camera + ambient\n'
     '  float fill = max(0.0, side * dot(normal, position));\n'
     '  return vec4(color * (diffuse * .62 + fill * .22 + .2) + .22 * color2 * specular, rgba.a);'),
], 'fill light from the camera')
