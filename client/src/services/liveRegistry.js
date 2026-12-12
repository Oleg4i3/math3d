// fork: state shared by the animation engine, MathBox components and LoopManager.
// Deliberately has no imports, so it cannot create import cycles.
const liveRegistry = {
  components: new Map(), // graphic id -> MathBox React component
  animating: false,
  loopManager: null
}
export default liveRegistry
