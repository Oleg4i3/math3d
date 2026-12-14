// @flow
import { t } from 'fork/i18n'
import React from 'react'
import styled from 'styled-components'
import { HEADER_HEIGHT_PX } from '../../../constants'
import OpenJsonButton from 'fork/OpenJsonButton'
import SaveJsonButton from 'fork/SaveJsonButton'
import LangButton from 'fork/LangButton'
import MatrixMenu from 'fork/MatrixMenu'
import GeneralSettings from 'fork/GeneralSettings'
import { UndoButton } from 'fork/undo'
import HeaderButton from './components/HeaderButton'
import TitleInput from './containers/TitleInput'
import ExamplesButton from './containers/ExamplesButton'
import store from 'store/index'
import HeaderMenu from './containers/HeaderMenu'
import { Menu } from 'antd'
const Item = Menu.Item

const HeaderContainer = styled.div`
  background-color: ${props => props.theme.gray[1]};
  height: ${ HEADER_HEIGHT_PX }px;
  display:flex;
  width:100%;
  align-items:center;
  justify-content: space-between;
  border-bottom: 1pt solid ${props => props.theme.gray[5]};
`

const HeaderGroup = styled.div`
  padding-left: 10px;
  padding-right: 10px;
  display:flex;
  align-items:center;
`

const Header = () => {
  return (
    <HeaderContainer>
      <HeaderGroup className='m3d-title'>
        <HeaderButton type='brand'>Math3D</HeaderButton>
        <TitleInput />
      </HeaderGroup>
      <HeaderGroup className='m3d-menu'>
        <HeaderMenu>
          <Item><UndoButton /></Item>
          <Item><MatrixMenu /></Item>
          <Item><ExamplesButton /></Item>
          <Item><OpenJsonButton /></Item>
          <Item><SaveJsonButton getState={store.getState}/></Item>
          <Item><LangButton /></Item>
          <Item><a href='help.html' target='_blank' rel='noopener noreferrer'>{t('Help')}</a></Item>
          <Item><GeneralSettings /></Item>
        </HeaderMenu>
      </HeaderGroup>
    </HeaderContainer>
  )
}

export default Header
