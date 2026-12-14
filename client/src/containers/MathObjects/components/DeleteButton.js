import { t } from 'fork/i18n'
import React from 'react'
import styled from 'styled-components'
import SubtleButton from 'components/SubtleButton'
import { Icon } from 'antd'

const StyledDeleteButton = styled(SubtleButton)`
  padding:0px;
  margin-right: -3px;
  margin-top: -6px;
  min-width:25px;
  max-width:25px;
  height:25px;
  position:absolute;
  right:0;
  top:0;
  display:flex;
  justify-content: center;
  align-items: center;
  font-size:133%;
  color: ${props => props.theme.gray[5]};
`

// fork: [collapse | eye] [clone] [delete], right to left
const StyledCloneButton = styled(StyledDeleteButton)`
  right: 25px;
  margin-right: 0;
`

const StyledCollapseButton = styled(StyledDeleteButton)`
  right: 50px;
  margin-right: 0;
`

export function CloneButton(props) {
  return (
    <StyledCloneButton {...props} title={props.title || 'Duplicate'}>
      <Icon type='copy' />
    </StyledCloneButton>
  )
}

export function VisibilityButton(props) {
  const { isVisible, ...rest } = props
  return (
    <StyledCollapseButton
      {...rest}
      title={isVisible ? 'Hide folder contents in the scene' : 'Show folder contents in the scene'}
      style={isVisible ? undefined : { color: '#f5222d' }}
    >
      <Icon type={isVisible ? 'eye' : 'eye-invisible'} />
    </StyledCollapseButton>
  )
}

export function CollapseButton(props) {
  const { isCollapsed, ...rest } = props
  return (
    <StyledCollapseButton {...rest} title={isCollapsed ? 'Expand' : 'Collapse'}>
      <Icon type={isCollapsed ? 'down' : 'up'} />
    </StyledCollapseButton>
  )
}

export default function DeleteButton(props) {
  return (
    <StyledDeleteButton {...props} title={t('Delete')}>
      <Icon
        type='delete'
      />
    </StyledDeleteButton>
  )
}
