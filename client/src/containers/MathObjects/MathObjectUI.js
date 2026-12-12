import MathObjectUI from './components/MathObjectUI'
import { connect } from 'react-redux'
import { setActiveObject } from './services/activeObject/actions'
import { getParent } from './selectors'
import { FOLDER } from './Folder/metadata'
import {
  deleteMathObject,
  setProperty
} from './actions'
import { effectiveDescription } from 'fork/autoName'
import { cloneObject, cloneFolder, deleteFolderWithContents } from 'fork/cloneDelete'

function getMathObjectData(state, id) {
  const { mathGraphics, mathSymbols, folders } = state
  let found = 0
  let value
  const substates = [mathGraphics, mathSymbols, folders]
  for (const substate of substates) {
    if (substate[id] ) {
      found += 1
      value = substate[id]
    }
  }

  if (found !== 1) {
    throw Error(`Expected ${id} to be present in exactly 1 of [mathGraphics, mathSymbols, folders] but it was present in ${found}`)
  }
  return value
}

function getIsDeletable(ownProps, sortableTree) {
  const { id, type, isDeleteable } = ownProps
  return isDeleteable !== undefined
    ? isDeleteable
    // otherwise, infer the value (fork: a folder with contents can be deleted, the last folder stays)
    : type === FOLDER
      ? sortableTree.root.includes(id) && sortableTree.root.length !== 1
      : true
}

const mapStateToProps = (state, ownProps) => {
  const { id } = ownProps
  const { sortableTree } = state
  const mathObjectData = getMathObjectData(state, id)
  const isDeleteable = getIsDeletable(ownProps, sortableTree)

  const parentId = getParent(sortableTree, id)

  const isFolder = ownProps.type === FOLDER
  const isUserFolder = isFolder && sortableTree.root.includes(id)

  return {
    isActive: state.activeObject === id,
    parentId,
    isDeleteable,
    // fork: clone / eye buttons (not for camera, axes, grids and their folders)
    canClone: isFolder ? isUserFolder : ownProps.isDeleteable !== false,
    canToggleVisible: isUserFolder,
    isFolderVisible: isFolder ? state.folders[id].hidden !== true : true,
    childCount: isFolder ? (sortableTree[id] || []).length : 0,
    positionInParent: sortableTree[parentId].indexOf(id),
    description: effectiveDescription(
      mathObjectData.type,
      mathObjectData.description,
      mathObjectData.name
    )
  }
}

const mapDispatchToProps = {
  setActiveObject,
  deleteMathObject,
  setProperty,
  cloneObject,
  cloneFolder,
  deleteFolderWithContents
}

export default connect(mapStateToProps, mapDispatchToProps)(MathObjectUI)
