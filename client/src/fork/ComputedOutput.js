// fork: renders children (the computed value line) only when the preference is on
import { usePrefs } from './prefs'

export default function ComputedOutput(props) {
  return usePrefs().showComputed ? props.children : null
}
