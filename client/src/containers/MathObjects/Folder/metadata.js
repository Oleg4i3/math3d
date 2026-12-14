// @flow
import { t } from 'fork/i18n'
export const FOLDER = 'FOLDER'
export const defaultSettings = {
  isCollapsed: false,
  isDropDisabled: false,
  isDragDisabled: false, // for the folder, not its items
  transformMatrix: '', // fork: see fork/folderTransform.js
  transformShift: '',
  hidden: false, // fork: eye icon; true hides all graphics of the folder
  description: t('Folder')
}
