// @flow
import { t } from 'fork/i18n'
import {
  SET_CREATION_DATE, typeof setCreationDate,
  SET_TITLE, typeof setTitle
} from './actions'
import type { ExtractReturn } from 'utils/flow'

type State = {
  title: string,
  versionAtCreation: ?string,
  creationDate: string
}

type Action = ExtractReturn<setTitle> | ExtractReturn<setCreationDate>

export const initialState: State = {
  title: t('Untitled'),
  indexBase: 0,
  versionAtCreation: process.env.REACT_APP_VERSION,
  creationDate: JSON.stringify(new Date())
}

export default function(state: State = initialState, action: Action) {

  switch (action.type) {

    case SET_TITLE: {
      const title = action.payload.title
      return { ...state, title }
    }

    case SET_CREATION_DATE: {
      const creationDate = action.payload.creationDate
      return { ...state, creationDate }
    }

    case 'SET_INDEX_BASE': {
      return { ...state, indexBase: action.payload }
    }

    default: {
      return state
    }

  }

}
