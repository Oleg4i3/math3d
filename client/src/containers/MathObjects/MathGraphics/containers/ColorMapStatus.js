// @flow
import { t, lang } from 'fork/i18n'
import 'fork/words'
// Side panel ("Color Map" tab) for ImplicitSurface and VectorField (fork addition)
import React from 'react'
import { connect } from 'react-redux'
import EvaluatedStatusSymbol from 'containers/MathObjects/MathGraphics/containers/EvaluatedStatusSymbol'
import { colors, colorMaps } from 'constants/colors'
import { Tabs } from 'antd'
import {
  StaticMathStyled,
  MathInputRHS
} from 'containers/MathObjects/containers/MathInput'
import { ColorScale } from '../ParametricSurface/containers/components/ColorScale'

const TabPane = Tabs.TabPane

const extendedColors = [...colors, ...Object.keys(colorMaps)]

type Props = {
  id: string,
  color: string,
  kind: 'implicit' | 'field'
}

function _ColorMapStatus(props: Props) {
  const { id, color, kind } = props
  const isField = kind === 'field'
  return (
    <EvaluatedStatusSymbol
      colors={extendedColors}
      id={id}
      extraTabs={
        <TabPane tab={t('Color Map')} key='colorMap'>
          <ColorScale color={color}/>
          <p>
            <StaticMathStyled latex={isField ? 'g(m)=' : 'f(X, Y, Z)='}/>
          </p>
          <MathInputRHS
            parentId={id}
            field='colorExpr'
            prefix={isField ? '_f(m)=' : '_f(X, Y, Z)='}
          />
          {isField
            ? (lang === 'uk' ? <p>{t('field-note')}</p> : <p>Here <strong>m</strong> = |F| / max|F| {'\u2208'} [0, 1] over the drawn lines; g(m) {'\u2208'} [0, 1] is passed to the palette.</p>)
            : (lang === 'uk' ? <p>{t('surface-note')}</p> : <p>Note: The values <strong>capital</strong> X, Y, Z represent scaled axis coordinates, and range from 0 to 1.</p>)
          }
          <p>
            <em>
              {lang === 'uk' ? t(isField ? 'field-palette' : 'surface-palette')
                : isField
                ? 'Pick a palette (rainbow, bluered, temperature) in the Color tab to color the lines by field strength; a plain color draws uniform lines.'
                : 'Pick a palette (rainbow, bluered, temperature) in the Color tab to enable the color map. Default: color by height (Z).'}
            </em>
          </p>
        </TabPane>
      }
    />
  )
}

const mapStateToProps = ( { mathGraphics }, ownProps) => ( {
  color: mathGraphics[ownProps.id].color
} )

export default connect(mapStateToProps)(_ColorMapStatus)
