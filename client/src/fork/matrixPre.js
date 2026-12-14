import { t } from 'fork/i18n'
// fork: expand \\matrix... tokens (MathQuill 3x3 matrix, column vectors) into mathjs array syntax
export function mathMatrixPre(t) {
  var re = /\\matrix(two|four|coltwo|col)?(?![a-zA-Z])/,
    guard = 0,
    m;
  while (guard++ < 500 && (m = re.exec(t))) {
    var k = m[1],
      n = k === "two" || k === "coltwo" ? 2 : k === "four" ? 4 : 3,
      flat = k === "col" || k === "coltwo",
      cnt = flat ? n : n * n,
      pos = m.index + m[0].length,
      cells = [],
      i,
      j,
      depth;
    for (i = 0; i < cnt; i++) {
      while (pos < t.length && /\s/.test(t[pos])) pos++;
      if (t[pos] !== "{") throw new Error(t('Incomplete matrix'));
      depth = 0;
      for (j = pos; j < t.length; j++) {
        if (t[j] === "{") depth++;
        else if (t[j] === "}" && --depth === 0) break;
      }
      cells.push(t.slice(pos + 1, j));
      pos = j + 1;
    }
    var rows = [];
    if (flat)
      rows = cells.map(function(c) {
        return "{" + c + "}";
      });
    else
      for (i = 0; i < n; i++)
        rows.push(
          "[" +
            cells
              .slice(i * n, (i + 1) * n)
              .map(function(c) {
                return "{" + c + "}";
              })
              .join(",") +
            "]"
        );
    var before = t.slice(0, m.index),
      after = t.slice(pos),
      pre = "",
      post = "",
      mm;
    if (/[A-Za-z0-9)\]}.]\s*$/.test(before)) {
      mm = /\\([a-zA-Z]+)\s*$/.exec(before);
      if (!mm || !/^(cdot|times|left|div|pm|mp)$/.test(mm[1])) pre = "*";
    }
    if (
      /^\s*(\\left\s*[\[(]|[\[(A-Za-z0-9.]|\\(?!cdot|times|right|div|pm|mp)[a-zA-Z]+)/.test(
        after
      )
    )
      post = "*";
    t = before + pre + "[" + rows.join(",") + "]" + post + after;
  }
  return t;
}
