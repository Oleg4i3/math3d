// fork: a folder can be hidden (eye icon). Its graphics are drawn as invisible,
// but their own `visible` flags are left alone, so showing the folder restores the scene as it was.
const cache = { graphics: null, folders: null, tree: null, result: null }
const forced = new WeakMap() // graphic settings -> hidden copy (stable identity, so unchanged objects do not re-render)

function hiddenCopy(g) {
  let h = forced.get(g)
  if (!h) {
    h = { ...g, visible: false, useCalculatedVisibility: false }
    forced.set(g, h)
  }
  return h
}

export function effectiveGraphics(mathGraphics, folders, tree) {
  if (cache.graphics === mathGraphics && cache.folders === folders && cache.tree === tree) {
    return cache.result
  }
  let result = mathGraphics
  const hiddenFolders = Object.keys(folders).filter((id) => folders[id] && folders[id].hidden === true)
  if (hiddenFolders.length) {
    result = { ...mathGraphics }
    const walk = (folderId) => {
      ;(tree[folderId] || []).forEach((id) => {
        if (result[id]) result[id] = hiddenCopy(mathGraphics[id])
        else if (tree[id]) walk(id)
      })
    }
    hiddenFolders.forEach(walk)
  }
  cache.graphics = mathGraphics
  cache.folders = folders
  cache.tree = tree
  cache.result = result
  return result
}
