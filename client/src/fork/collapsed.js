// fork: per-object collapsed state (UI only, not saved with the scene)
const collapsed = new Set()
const subs = new Set()
export const isCollapsed = (id) => collapsed.has(id)
export function toggleCollapsed(id) {
  if (collapsed.has(id)) collapsed.delete(id)
  else collapsed.add(id)
  subs.forEach((f) => f(id))
}
export function subscribeCollapsed(f) {
  subs.add(f)
  return () => subs.delete(f)
}
