// fork: the M and t fields of a folder
import React, { useState } from 'react'
import { connect } from 'react-redux'
import MathInput from 'containers/MathObjects/containers/MathInput/components/MathInput'
import { setProperty } from 'containers/MathObjects/actions'
import { evalTransform, hasTransform } from 'fork/folderTransform'

const row = { display: 'flex', alignItems: 'center', padding: '2px 8px 2px 24px' }

function FolderTransform({ id, folder, isUserFolder, setProperty }) {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState({})
  if (!isUserFolder) return null
  if (!open && !hasTransform(folder)) {
    return <div style={row}><a onClick={() => setOpen(true)}>+ transform</a></div>
  }
  let message = errors.transformMatrix || errors.transformShift
  if (!message) {
    try { evalTransform(folder, (window.evaluationResult || {}).scope || {}) }
    catch (err) { message = err.message }
  }
  const field = (key, label) => {
    const report = (error) => setErrors((old) => ({ ...old, [key]: error.errorMsg }))
    return (
      <div style={row}>
        <span style={{ width: 24 }}>{label}</span>
        <MathInput
          size='small'
          style={{ flex: 1 }}
          allowEmpty={true}
          latex={folder[key] || ''}
          errorMsg={errors[key]}
          onValidatorAndErrorChange={report}
          onValidatedTextChange={(latex, error) => {
            // store first: a re-render with the old text would throw the cursor to the end
            setProperty(id, 'FOLDER', key, latex)
            report(error)
          }}
        />
      </div>
    )
  }
  return (
    <div>
      {field('transformMatrix', 'M =')}
      {field('transformShift', 'S =')}
      {message && <div style={{ ...row, color: '#cf1322' }}>{message}</div>}
    </div>
  )
}

export default connect(
  (state, { id }) => ({
    folder: state.folders[id],
    isUserFolder: state.sortableTree.root.includes(id),
    sliderValues: state.sliderValues // re-check the message when values change
  }),
  { setProperty }
)(FolderTransform)
