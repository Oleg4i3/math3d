import MathBoxScene from './components/MathBoxScene'
import { connect } from 'react-redux'
import { setError } from 'services/errors'
import { effectiveGraphics } from 'fork/folderVisibility'

const mapStateToProps = ( { mathGraphics, evalErrors, renderErrors, folders, sortableTree } ) => ( {
  // fork: graphics inside hidden folders are drawn as invisible
  mathGraphics: effectiveGraphics(mathGraphics, folders, sortableTree),
  evalErrors,
  renderErrors,
  order: Object.keys(mathGraphics),
  folders,
  sortableTree
} )

const mapDispatchToProps = {
  setError
}

export default connect(mapStateToProps, mapDispatchToProps)(MathBoxScene)
