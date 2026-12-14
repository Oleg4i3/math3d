// @flow
import { t } from 'fork/i18n'
import 'fork/words'
import type { MetaData } from './types'
import { capitalize } from 'utils/helpers'
import type { MathObjectWrapper, Settings, Support } from '../MathObject'

/**
 * Contains metadata about MathGraphic and coerces it into a form consumable
 * by other sources
 */
export default class MathGraphic implements MathObjectWrapper {

  type: string
  defaultSettings: Settings
  uiComponent: Function
  mathboxComponent: Function
  computedProps: Array<string>
  primaryMathProps: Array<string>
  support: Support
  reducer = 'mathGraphics'

  constructor( { type, description, metadata, uiComponent, mathboxComponent, support = 'full' }: {
    type: string,
    description?: string,
    metadata: MetaData,
    uiComponent: Function,
    mathboxComponent: Function,
    support?: Support
  } ) {
    this.type = type
    this.support = support
    this.uiComponent = uiComponent
    this.mathboxComponent = mathboxComponent
    this.defaultSettings = MathGraphic.getDefaultSettings(type, metadata, description)
    // fork: primary expression fields = the example content of a new object
    this.primaryMathProps = Object.keys(metadata)
      .filter(key => metadata[key].inputType === 'math' && metadata[key].isPrimary && key !== 'colorExpr')
    this.computedProps = Object.keys(metadata)
      .filter(key => metadata[key].inputType === 'math')
  }

  static getDefaultSettings(type: string, metadata: MetaData, description: ?string) {
    const initial = {
      type,
      description: t(description || capitalize(type)),
      useCalculatedVisibility: false
    }
    return Object.keys(metadata).reduce((acc, property) => {
      acc[property] = metadata[property].defaultValue
      return acc
    }, initial)
  }

}
