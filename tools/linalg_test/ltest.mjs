import fs from 'fs'
const src=fs.readFileSync('/tmp/claude-0/src/client/src/utils/mathjs/linalg.js','utf8')
fs.writeFileSync('/tmp/claude-0/linalg_t.mjs',src)
const L=await import('/tmp/claude-0/linalg_t.mjs')
const cases=JSON.parse(fs.readFileSync('/tmp/claude-0/cases.json'))
const out=cases.map(M=>({M, ev:L.eigvals(M), ei:L.eigvalsim(M), evec:L.eigvecs(M), s:L.svdvals(M), U:L.svdU(M), V:L.svdV(M)}))
fs.writeFileSync('/tmp/claude-0/ltest.json',JSON.stringify(out))
