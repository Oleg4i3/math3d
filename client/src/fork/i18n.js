// fork: interface language (English / Ukrainian). t(english) returns the text in the chosen language.
const KEY = 'm3d-lang' // shared with help.html
const RESTORE = 'm3d-restore'
const read = (store, key) => { try { return window[store].getItem(key) } catch (e) { return null } }

export const lang = read('localStorage', KEY) || (/^uk/.test(navigator.language) ? 'uk' : 'en')
export const restored = read('sessionStorage', RESTORE)
try { window.sessionStorage.removeItem(RESTORE) } catch (e) {}

// switching reloads the page; the scene is carried over in sessionStorage
export function switchLang(scene) {
  try {
    window.sessionStorage.setItem(RESTORE, JSON.stringify(scene))
    window.localStorage.setItem(KEY, lang === 'uk' ? 'en' : 'uk')
  } catch (e) { return }
  window.location.reload()
}

const UK = {
  'Matrices': 'Матриці', 'Add slider for': 'Додати слайдер для',
  'Add Object': 'Додати об’єкт', 'Folder': 'Папка', 'A Folder': 'Папка',
  'Variable or Function': 'Змінна або функція', 'Variable Slider': 'Слайдер', 'Toggle Switch': 'Перемикач', 'Boolean Variable': 'Логічна змінна',
  'Point': 'Точка', 'Line': 'Пряма / відрізок', 'Vector': 'Вектор', 'Vector Field': 'Векторне поле',
  'Parametric Curve': 'Параметрично задана крива', 'Parametric Surface': 'Параметрично задана поверхня', 'Implicit Surface': 'Неявно задана поверхня',
  'Explicit Surface': 'Явно задана поверхня', 'Explicit Surface (Polar)': 'Явно задана поверхня (полярна)', 'Unstable Feature': 'Нестабільна функція',
  'Main': 'Головна', 'Axes &': 'Осі та', 'Camera': 'Камера', 'Camera Controls': 'Керування камерою', 'Axes and Grids': 'Осі та сітки',
  'Untitled': 'Без назви', 'Help': 'Довідка', 'Examples': 'Приклади', 'Settings': 'Налаштування', 'Undo': 'Скасувати', 'Undo (Ctrl+Z)': 'Скасувати (Ctrl+Z)',
  'Open JSON': 'Відкрити JSON', 'Save JSON': 'Зберегти JSON', 'Delete': 'Видалити', 'Cancel': 'Скасувати', 'Folder deleted.': 'Папку видалено.',
  'Drag an object here to add it to this folder...': 'Перетягніть сюди об’єкт, щоб додати його до папки...',
  'Matrix 3×3': 'Матриця 3×3', 'Column 3×1': 'Стовпець 3×1', 'Index xᵢ': 'Індекс xᵢ', 'Cross ×': 'Вект. добуток ×',
  'Insert 3×1 column vector (for affine maps: M·v + b)': 'Вставити вектор-стовпець 3×1 (для афінних перетворень: M·v + b)',
  'Insert 3×3 matrix (Ctrl+M)': 'Вставити матрицю 3×3 (Ctrl+M)', 'Insert cross product × (for 3D vectors)': 'Вставити векторний добуток × (для 3D-векторів)',
  'Insert subscript index (x_i, M_{i,j})': 'Вставити нижній індекс (x_i, M_{i,j})',
  'Index starts at (saved with the scene):': 'Індекси починаються з (зберігається у сцені):',
  'Show computed values of variables': 'Показувати обчислені значення змінних',
  'Fill in an example when adding objects': 'Заповнювати новий об’єкт прикладом',
  'Offer the demo model (cheese) when the page opens': 'Пропонувати демо-модель (сир) під час відкриття',
  'Show the demo model?': 'Показати демо-модель?', 'No, empty project': 'Ні, порожній проєкт', 'Yes, show the demo': 'Так, показати демо',
  'Back and forth': 'Туди й назад', 'Pause at the ends, s': 'Пауза на кінцях, с', 'Animation': 'Анімація',
  'Animation settings: back and forth, pause at the ends': 'Налаштування анімації: туди й назад, пауза на кінцях',
  'Loading the demo…': 'Завантаження демо…', 'Loading the scene…': 'Завантаження сцени…', 'Don’t ask again': 'Більше не запитувати',
  'demo-text': 'Демо — це миша в шматку сиру з поверхонь, параметричної кривої та відрізків. Усе обертається, бо кожна папка множиться на матрицю R, яка залежить від слайдера a. Тягніть, щоб обертати, прокручуйте для масштабу, змінюйте формули ліворуч.',
  'demo-more': 'Інші приклади — у меню «Приклади»; власні сцени можна зберігати та відкривати як файли JSON.',
  'Click: show / hide. Hold: choose colour': 'Клік: показати / сховати. Утримання: вибрати колір',
  'Slider step (empty = range/100)': 'Крок слайдера (порожньо = діапазон/100)', 'step': 'крок', 'auto': 'авто',
  'Axes:': 'Осі:', 'Axis:': 'Вісь:', 'Min:': 'Мін:', 'Max:': 'Макс:', 'Scale:': 'Масштаб:', 'Name:': 'Назва:', 'Value:': 'Значення:',
  'Rotate:': 'Обертання:', 'Zoom:': 'Масштабування:', 'Pan:': 'Зсув:', 'Computed Camera:': 'Обчислена камера:', 'Position:': 'Позиція:', 'Look At:': 'Напрямок на:', 'Perspective depth:': 'Глибина перспективи:',
  'z-index': 'z-порядок', 'z-bias': 'z-зсув', 'calculated visibility': 'умова видимості', 'label visible': 'показувати підпис', 'label size': 'розмір підпису', 'ticks visible': 'показувати поділки',
  'smoothing (0-3)': 'згладжування (0-3)', 'x gridlines': 'лінії сітки x', 'y gridlines': 'лінії сітки y', 'z gridlines': 'лінії сітки z',
  'field lines (off: arrows)': 'лінії поля (вимк.: стрілки)', 'seed plane [±axis, offset]': 'площина старту [±вісь, зсув]',
  'slice plane [axis, offset] (axis 0 or empty: off)': 'площина перерізу [вісь, зсув] (0 або порожньо: вимк.)', 'slice plane frame': 'рамка перерізу',
  'stop spheres [[x, y, z, r], ...] (lines end inside)': 'сфери зупинки [[x, y, z, r], ...]', 'slice heat map (field magnitude)': 'теплова карта перерізу (|F|)',
  'seed pattern: grid | rings': 'розташування: grid | rings', 'lines (for seed plane)': 'кількість ліній (для площини)', 'seed points (list)': 'точки старту (список)',
  'grid seeds [nx, ny, nz] (slice: normal axis ignored)': 'сітка старту [nx, ny, nz]', 'arrow scale (arrows mode)': 'масштаб стрілок', 'arrowheads': 'наконечники',
  'arrows per line': 'стрілок на лінію', 'arrowhead size': 'розмір наконечника',
  'opacity': 'непрозорість', 'width': 'товщина', 'size': 'розмір', 'samples': 'точок', 'color': 'колір', 'start': 'стрілка на початку', 'end': 'стрілка в кінці',
  'All': 'Усе', 'Sel ◀': 'Вид ◀', 'Sel ▶': 'Вид ▶', 'Copy': 'Копія', 'Cut': 'Вирізати', 'Paste': 'Вставити',
  'M must be a 3×3 matrix of numbers': 'M має бути числовою матрицею 3×3', 'S must be a vector with 3 numbers': 'S має бути вектором із 3 чисел',
  'Incomplete matrix': 'Матриця заповнена не повністю', 'Parse Error': 'Помилка розбору',
  'The field is zero or undefined at all seed points.': 'Поле нульове або невизначене в усіх точках старту.',
  'Expected an integer N or [columns, rows].': 'Очікується ціле N або [стовпці, рядки].', 'Expected [nx, ny, nz].': 'Очікується [nx, ny, nz].',
  '|M| of a matrix is not defined here; use det(M)': '|M| для матриці тут не визначено; використайте det(M)',
  'range: from 0 to 2000 values': 'range: від 0 до 2000 значень', 'list: count must be from 1 to 2000': 'list: кількість має бути від 1 до 2000',
  // demo scene
  'Cheese': 'Сир', 'Cheese wedge': 'Шматок сиру', 'Mouse tail': 'Хвіст миші', 'Mouse head': 'Голова миші',
  // example titles
  'Solenoid magnetic field (simplified model, cross-section toggle)': 'Магнітне поле соленоїда (спрощена модель, переріз)',
  'Electric Dipole Field (Two Point Charges, cross-section & equipotentials)': 'Поле електричного диполя (переріз, еквіпотенціалі)',
  'Three Point Charges Electric Field (vertical cross-section & equipotentials)': 'Поле трьох точкових зарядів (переріз, еквіпотенціалі)',
  'Bar Magnet Magnetic Field (exact charged-face model, vertical cross-section toggle)': 'Поле штабового магніту (точна модель, переріз)',
  'Rectangular Current Loop Magnetic Field (Biot-Savart, vertical cross-section toggle)': 'Поле прямокутного витка (Біо–Савар, переріз)',
  'Straight Wire Magnetic Field (Biot-Savart, horizontal cross-section toggle)': 'Поле прямого провідника (Біо–Савар, переріз)',
  'Planet and satellite (rotating planet, surface analemma, Kepler orbit)': 'Планета й супутник (обертання, аналема, орбіта Кеплера)',
  'Hertz dipole, far zone: E loops (plane y=0), B rings (plane z=0), probe along x': 'Диполь Герца, далека зона: петлі E, кільця B, пробна точка на x'
}

export const addWords = (words) => Object.assign(UK, words)

export const t = (s) => (lang === 'uk' && UK[s]) || s

// error messages: exact ones from the table, then the ones carrying a name
const PATTERNS = [
  [/^Eval Error: Depends on undefined symbol\(s\) (.*)$/, 'Помилка обчислення: невідомі символи $1'],
  [/^Undefined symbol (.*)$/, 'Невідомий символ $1'],
  [/^Parse Error:? ?(.*)$/, 'Помилка розбору: $1']
]
export const te = (msg) => {
  if (lang !== 'uk' || typeof msg !== 'string') return msg
  if (UK[msg]) return UK[msg]
  const hit = PATTERNS.find(([re]) => re.test(msg))
  return hit ? msg.replace(hit[0], hit[1]) : msg
}

// built-in scenes (demo, examples): translate their titles and descriptions
export const tScene = (scene) => (lang !== 'uk' ? scene : JSON.parse(JSON.stringify(scene), (k, v) =>
  (k === 'title' || k === 'description') && typeof v === 'string' ? t(v) : v))
