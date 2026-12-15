// fork: tooltips of the object settings, [English, Ukrainian]
import { lang } from 'fork/i18n'
import './words'

const H = {
  visible: ['Show or hide the object', 'Показати або сховати об’єкт'],
  calculatedVisibility: ['A condition, e.g. a>0 (a is your slider): the object is shown while it is true. Empty: always shown', 'Умова, наприклад a>0 (a — ваш слайдер): об’єкт видно, поки вона істинна. Порожньо — видно завжди'],
  opacity: ['From 0 (transparent) to 1 (solid)', 'Від 0 (прозорий) до 1 (суцільний)'],
  zIndex: ['Drawing order: a larger value is drawn on top', 'Порядок малювання: більше значення — вище'],
  zBias: ['Pulls the object slightly towards the viewer, to stop flickering of coinciding surfaces', 'Трохи наближає об’єкт до глядача, щоб поверхні, що збігаються, не мерехтіли'],
  size: ['Size of the arrowhead or of the point', 'Розмір наконечника стрілки або точки'],
  width: ['Thickness of the line', 'Товщина лінії'],
  start: ['Arrowhead at the beginning', 'Стрілка на початку'],
  end: ['Arrowhead at the end', 'Стрілка в кінці'],
  samples: ['Number of computed points: more is smoother and slower', 'Кількість обчислених точок: більше — плавніше й повільніше'],
  uSamples: ['Points along the first parameter: more is smoother and slower', 'Точок за першим параметром: більше — плавніше й повільніше'],
  vSamples: ['Points along the second parameter', 'Точок за другим параметром'],
  gridU: ['Number of grid lines across the first parameter', 'Кількість ліній сітки за першим параметром'],
  gridV: ['Number of grid lines across the second parameter', 'Кількість ліній сітки за другим параметром'],
  gridX: ['Grid lines x = const', 'Лінії сітки x = const'], gridY: ['Grid lines y = const', 'Лінії сітки y = const'], gridZ: ['Grid lines z = const', 'Лінії сітки z = const'],
  gridOpacity: ['Opacity of the grid lines, 0 to 1', 'Непрозорість ліній сітки, від 0 до 1'],
  gridWidth: ['Thickness of the grid lines', 'Товщина ліній сітки'],
  shaded: ['Lighting of the surface; off gives a flat colour', 'Освітлення поверхні; вимкнено — рівний колір'],
  smooth: ['Smoothing passes, 0 to 3', 'Кроки згладжування, від 0 до 3'],
  label: ['Text of the label', 'Текст підпису'], labelVisible: ['Show the label', 'Показувати підпис'], labelSize: ['Font size of the label', 'Розмір шрифту підпису'],
  arrow: ['Arrowhead at the positive end of the axis; its size is the “size” field', 'Стрілка на додатному кінці осі; її розмір — поле «розмір»'],
  ticksVisible: ['Show the numbers on the axis', 'Показувати числа на осі'],
  min: ['Start of the axis', 'Початок осі'], max: ['End of the axis', 'Кінець осі'], scale: ['Stretch of the axis', 'Розтяг осі'], axis: ['Direction: x, y or z', 'Напрямок: x, y або z'],
  divisions: ['Number of grid cells [along, across]', 'Кількість клітин сітки [вздовж, впоперек]'], snap: ['Align grid lines with round values', 'Вирівнювати лінії за круглими значеннями'],
  fieldLines: ['On: field lines; off: arrows on a grid', 'Увімкнено: лінії поля; вимкнено: стрілки на сітці'],
  seedPlane: ['[±axis, offset] or [±axis, offset, radius]; axis 1=x, 2=y, 3=z', '[±вісь, зсув] або [±вісь, зсув, радіус]; вісь 1=x, 2=y, 3=z'],
  seeds: ['Your own start points [[x,y,z], …]', 'Власні точки старту [[x,y,z], …]'],
  seedPattern: ['grid or rings', 'grid (сітка) або rings (кільця)'],
  lines: ['Number of lines started on the seed plane', 'Кількість ліній з площини старту'],
  slice: ['[axis, offset]: draw lines in a cross-section', '[вісь, зсув]: лінії в площині перерізу'],
  sliceFrame: ['Border of the cross-section', 'Рамка перерізу'], sliceHeatmap: ['Colour the section by |F|', 'Забарвити переріз за |F|'],
  stopSpheres: ['[[x,y,z,r], …]: lines end inside', '[[x,y,z,r], …]: лінії закінчуються всередині'],
  autoSeed: ['Start lines on the stop spheres', 'Починати лінії зі сфер зупинки'],
  arrowCount: ['Arrowheads on each line', 'Наконечників на кожній лінії'],
  colorExpr: ['Formula of the colour, from 0 to 1', 'Формула кольору, від 0 до 1']
}

export const hint = (property) => (H[property] ? H[property][lang === 'uk' ? 1 : 0] : null)
