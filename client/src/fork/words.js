// fork: more dictionary entries (settings, camera, colour tabs)
import { addWords } from 'fork/i18n'
import examplesUk from 'fork/examplesUk.json'

addWords(examplesUk) // texts of the built-in scenes

addWords({
  'arrowhead': 'стрілка',
  'Axis': 'Вісь', 'Grid': 'Сітка',
  'User-Controlled Camera:': 'Камера під керуванням користувача:', 'auto seed from stop spheres': 'автозасів зі сфер зупинки',
  'seed pattern: grid | rings': 'розташування: grid | rings', 'seed points (list)': 'точки старту (список)',
  'visible': 'видимий', 'label': 'підпис', 'shaded': 'освітлення', 'u samples': 'точок за u', 'v samples': 'точок за v', 'x samples': 'точок за x', 'y samples': 'точок за y', 'r samples': 'точок за r', 'θ samples': 'точок за θ',
  'grid u': 'лінії сітки u', 'grid v': 'лінії сітки v', 'grid x': 'лінії сітки x', 'grid y': 'лінії сітки y', 'grid r': 'лінії сітки r', 'grid θ': 'лінії сітки θ',
  'grid opacity': 'непрозорість сітки', 'grid width': 'товщина сітки', 'divisions': 'поділки', 'snap': 'прив’язка', 'min': 'мін', 'max': 'макс', 'scale': 'масштаб', 'axis': 'вісь',
  'Use Orthographic Projection:': 'Ортографічна проєкція:', 'on': 'так', 'off': 'ні',
  'Color': 'Колір', 'Color Map': 'Колірна карта',
  'field-note': 'Тут m = |F| / max|F| ∈ [0, 1] на намальованих лініях; g(m) ∈ [0, 1] задає колір палітри.',
  'surface-note': 'Великі X, Y, Z — це координати, зведені до проміжку від 0 до 1.',
  'field-palette': 'Оберіть палітру (rainbow, bluered, temperature) на вкладці «Колір», щоб фарбувати лінії за силою поля; простий колір малює однакові лінії.',
  'surface-palette': 'Оберіть палітру (rainbow, bluered, temperature) на вкладці «Колір», щоб увімкнути колірну карту. Типово: колір за висотою (Z).'
})
