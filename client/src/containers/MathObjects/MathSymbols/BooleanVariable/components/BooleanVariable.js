// @flow
import { t } from 'fork/i18n'
import React, { PureComponent } from 'react'
import { Switch } from 'antd'
import MathObjectUI from 'containers/MathObjects/MathObjectUI'
import { MainRow, Cell, Label } from 'containers/MathObjects/components'
import {
  MathInputLHS
} from 'containers/MathObjects/containers/MathInput'
import { BOOLEAN_VARIABLE } from '../metadata'
import typeof { setProperty } from 'containers/MathObjects/actions'

type Props = {
  id: string,
  setProperty: setProperty,
  value: bool
}

export default class BooleanVariable extends PureComponent<Props> {

  onChange = (value: bool) => {
    this.props.setProperty(this.props.id, BOOLEAN_VARIABLE, 'value', value)
  }

  render() {
    return (
      <MathObjectUI
        id={this.props.id}
        type={BOOLEAN_VARIABLE}
      >
        <MainRow>
          <Cell>
            <Label>
              {t('Name:')}
            </Label>
            <MathInputLHS
              parentId={this.props.id}
            />
          </Cell>
          <Cell>
            <Label>
              {t('Value:')}
            </Label>
            <Switch
              checkedChildren='On'
              unCheckedChildren='Off'
              checked={this.props.value}
              onChange={this.onChange}
            />
          </Cell>
        </MainRow>
      </MathObjectUI>
    )
  }

}
