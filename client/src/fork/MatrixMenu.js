// fork: all matrix tools under one header button
import React from 'react'
import { Dropdown, Menu, Icon } from 'antd'
import { t } from 'fork/i18n'
import { mathInsertMatrix3, mathInsertCol3, mathInsertCross, mathInsertIndex } from 'fork/matrixUI'

const TOOLS = [
  ['Matrix 3×3', 'table', mathInsertMatrix3, 'Ctrl+M'],
  ['Column 3×1', 'bars', mathInsertCol3],
  ['Index xᵢ', 'font-size', mathInsertIndex],
  ['Cross ×', 'close', mathInsertCross]
]
// the formula must keep the focus, so that there is a place to insert into
const keepFocus = (e) => e.preventDefault()

export default function MatrixMenu() {
  const overlay = (
    <div onMouseDown={keepFocus}>
      <Menu prefixCls='ant-dropdown-menu' selectable={false} onClick={({ key }) => TOOLS[key][2]()}>
        {TOOLS.map(([label, icon, , hint], i) => (
          <Menu.Item key={String(i)}>
            <Icon type={icon} /> {t(label)}{hint ? ` (${hint})` : ''}
          </Menu.Item>
        ))}
      </Menu>
    </div>
  )
  return (
    <Dropdown overlay={overlay} trigger={['click']}>
      <span onMouseDown={keepFocus}>
        <Icon type='table' style={{ paddingRight: 4 }} />
        {t('Matrices')} <Icon type='down' />
      </span>
    </Dropdown>
  )
}
