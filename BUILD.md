# math3d fork — сборка из исходников

База: ChristopherChudzicki/math3d-react, коммит ead46e6 (2026-11-10, #399).
Наши правки лежат поверх неё:

| Где | Что |
|---|---|
| client/src/components/MathBox/MathBoxComponents.js | ImplicitSurface (marching cubes, сглаживание, цветовые карты, линии сетки) и VectorField (линии поля, стрелки, срез, тепловая карта, автопосев, патч симметрии/утончения) |
| client/src/containers/MathObjects/MathGraphics/metadata.js | поля настроек для этих двух объектов |
| client/src/containers/MathObjects/MathGraphics/{ImplicitSurface,VectorField}/ | формы настроек, вкладка Color Map |
| client/src/containers/MathObjects/MathSymbols/VariableSlider/ | поле step слайдера и шаг кнопками |
| client/src/fork/matrixPre.js, matrixUI.js | матрицы 3x3 / столбцы, Ctrl+M, «Add slider for ...» |
| client/src/fork/{Open,Save}JsonButton.js, ExamplesFromFiles.js | JSON-файлы без сервера, примеры |
| client/src/views/MainView/{Header,Examples}/ | шапка (Matrix/Column/Examples/Open/Save), панель примеров |
| client/src/index.js | HashRouter (работает с file://), без аналитики |
| tools/apply_vendor_patches.py | правки node_modules: фабрика WebGL2-рендерера (threestrap), индикатор загрузки, нормали strip (mathbox), кэш select() |
| tools/template.html | голова страницы: WebGL2-совместимость, диагностика, MathQuill с командами матриц, примеры |
| tools/build_standalone.py | сборка одного автономного math3d.html |

## Сборка (Node 22)

    cd client
    npm ci --ignore-scripts
    python3 ../tools/apply_vendor_patches.py
    NODE_PATH=src NODE_OPTIONS=--openssl-legacy-provider CI=false GENERATE_SOURCEMAP=false npx react-scripts build
    python3 ../tools/build_standalone.py ../dist/math3d.html

Лёгкие примеры встроены в tools/template.html как window.__M3D_EXAMPLES (кнопка Examples).
Если меняете набор примеров, замените этот блок или положите рядом examples.json.
Тяжёлые и вспомогательные сцены лежат в demos/*.json и открываются через Open JSON
(demos/electric_charged_cylinder.json открывается ~10 с, это нормально).

## Правки декабря 2026 (v2)

| Где | Что |
|---|---|
| client/src/fork/prefs.js, GeneralSettings.js, ComputedOutput.js | общие настройки (localStorage): показ вычисленных значений (по умолчанию выкл.), вставка примера при добавлении объектов (по умолчанию вкл.) |
| client/src/fork/undo.js, store/reducer.js, store/index.js | Undo: кнопка в шапке и Ctrl+Z (снимки сцены, набор текста склеивается) |
| client/src/fork/collapsed.js, MathObjects/components/{MathObjectUI,DeleteButton}.js | иконка удаления и кнопка сворачивания объекта |
| client/src/fork/PerspectiveSlider.js, Camera/index.js, MathBoxComponents.js (Camera) | слайдер глубины перспективы (0 = как ортографическая) |
| MathBoxComponents.js (Axis) | цвет оси красит и тики/подписи, толщина — и тики |
| utils/mathParsing/{preprocessors/preprocessMathQuill,Parser}.js, fork/matrixUI.js | векторное произведение \times (через оператор %, приоритет умножения) и кнопка Cross × |
| tools/template.html | диагностика удалена; пример диполя Герца (фаза 0..3) |

## Правки декабря 2026 (v3)

| Где | Что |
|---|---|
| MathGraphics/metadata.js (`labeled`), MathBoxComponents.js (Point/Line/Vector/Axis) | подпись объекта того же цвета, что объект; размер подписи — настройка `label size` (по умолчанию 16); у оси размер относится к названию оси, не к тикам |
| fork/defaultRanges.js, ControllerHeader.js | при выключенном «Fill in an example…» пределы аргументов остаются: декартовы −5..5, u/v/θ/t — [−π, π], r — [0, 5] |
| fork/autoName.js, MathObjects/MathObjectUI.js, MathSymbols/*/metadata.js, UserControls/ControlsDrawer.js | заголовок переменной/функции/слайдера/переключателя по умолчанию пуст и показывает имя (f(x), V_iso); свой заголовок имеет приоритет; подписи в меню Add Object заданы отдельно |

## v4
if(), индексы (utils/mathjs/indexing.js, настройка 0/1 в сцене), обрезанная по области определения сетка (buildClipped/syncClipped), jQuery встроен в template.html.

## v6
Примеры: индексы с 0, движущиеся заряды через list(expr,k,n). Новые функции at_/list в indexing.js.

## Правки декабря 2026 (v7)

| Где | Что |
|---|---|
| tools/apply_vendor_patches.py (п. 5) | mathjs FunctionNode: функции с rawArgs (if, sub_, at_, list) внутри пользовательских функций получали полную копию scope на каждый вызов; теперь дочерний scope через Object.create |
| client/src/utils/mathjs/indexing.js | кэш compile() узлов, if() считает условие один раз, list() работает с дочерним scope |
| VariableSlider/components/AnimationControls.js, services/animationEngine.js | анимация слайдера стартует и при повторном использовании компонента (одинаковый id в соседних сценах); метод isRunning |
| client/src/fork/cloneDelete.js, containers/MathObjects/{MathObjectUI,components/MathObjectUI,components/DeleteButton}.js | кнопки «клонировать объект/папку» и глаз у папки; удаление папки с содержимым (подтверждение, один шаг Undo, уведомление с Undo); имена клонов переменных получают суффикс a_{2} |
| client/src/fork/folderVisibility.js, containers/MathBoxScene/index.js, Folder/metadata.js | свойство папки hidden: графика скрытой папки рисуется невидимой, собственные флаги visible объектов не трогаются |
| client/src/fork/{startScene,StartExampleModal,prefs,GeneralSettings}.js, store/index.js, views/MainView/index.js | стартовая сцена «кусочек сыра» и окно «Do not show this example again» (флаг hideStartExample в localStorage, возвращается в Settings) |
| tools/template.html | пример «Planet and satellite»: период M = 2π; пример «заряженный цилиндр» убран из встроенных (demos/) |
| demos/ | cheese.math3d.json (стартовая сцена), electric_charged_cylinder.json (тяжёлый пример) |

Известное: у активного объекта с длинной формулой шапка расширяется, и кнопки в углу сдвигаются
в момент нажатия, поэтому первый клик по ним у такого объекта может не сработать (так же у «Удалить»).
Тесты: 8 падающих тестов (7 файлов) были и в v6 (импорт three в jest, один тест постпроцессоров).

## v8
Быстрый старт: mathbox warmup 2 → 64, inspect выключен (tools/apply_vendor_patches.py, п. 6). Кольца на заставке скрыты (tools/template.html).

## v9
Папка: поля M (3×3) и t, все её графики преобразуются как p' = M p + t (fork/folderTransform.js, FolderTransform.js, FolderGroup в MathBoxComponents.js, animationEngine.js). Стартовый сыр вращается: слайдер a, матрица R.

## v10
Пустая сцена действительно пустая; новые графики получают разные цвета (fork/nextColor.js), подсказка на кружке цвета; isPanEnabled по умолчанию true; поле сдвига папки называется S, в демо S=[-3,-2,-1]; курсор в полях M/S не прыгает; наконечник стрелки идёт по хорде кривой (apply_vendor_patches.py, п. 7).

## v11
Анимация слайдера идёт по шагу step; Line принимает массив отрезков [[p,q],[r,s],...] (например list([p, q_k], k, n)). Демо demos/mouse.math3d.json.

## v12
Мышь встроена в стартовый сыр: папки Mouse tail / Mouse head, сдвиг R·смещение + S.

## v13
Голова мыши торчит из боковой грани сыра.

## v14
На конце хвоста мыши длинный конус (объект Tail tip).

## v15
Tail tip: shaded выключен.

## v16
README переписан: только отличия форка.

## v17
README: украинская часть вместо русской.

## v18
Старт с пустого проекта, демо загружается по кнопке; до загрузки кода видна надпись Loading.

## v19
Соленоид: квадратура из 6 узлов вместо 4 (убрана ложная петля поля). На линиях поля только конусы. Длинное название не выталкивает меню. Панель клавиш для сенсорных экранов (fork/touchKeys.js). Длинные формулы ограничены шириной экрана и сворачиваются по клику на сцену.

## v20
Соленоид: возвращена исходная 4-точечная модель; линии стартуют только внутри обмотки (seedPlane [ось, смещение, радиус]).

## v21
abs при вводе превращается в |…|; |x| вычисляется (число: модуль, вектор: длина).

## v22
Новые функции (utils/mathjs/extra.js): ln logb root range identity heaviside cases and/or/not, орты, arc-функции; починены max, min. help.html (EN/UA), ссылка Help в шапке.

## v23
Язык интерфейса EN/UA (fork/i18n.js, кнопка в шапке, при переключении сцена сохраняется). Матричные инструменты собраны в меню Matrices.

## v24
Перевод настроек, камеры, цветовой карты, названий объектов; подсказки к настройкам (fork/hints.js); прокрутка окна настроек; убрана плашка Unstable; раздел справки о векторном поле.

## v25
Описания объектов в примерах переведены (fork/examplesUk.json); две строки в Settings; стрелки на осях (настройка arrow у оси, выключена по умолчанию).

## v26
Быстрый старт демо (сыр+мышь): 109 → 51 шейдерная программа, расчёт сетки ×15 → ×1.
MathBoxComponents.js: (1) syncClipped (обрезка поверхности с «дырами») вызывался после КАЖДОГО обработчика свойств, т.е. ~15 раз подряд при создании объекта, и каждый раз заново считал всю сетку через mathjs; теперь тяжёлая часть выполняется только при изменении свойств, от которых она зависит (clipKey), значения вершин кэшируются; (2) линии сетки gridU/gridV и узлы обрезки (.clip) создаются только когда нужны (сетка > 0, поверхность действительно с дырами) — раньше у каждой поверхности было по 5 отрисовываемых объектов, и mathbox на warmup компилировал шейдер для каждого, даже для скрытых.

## v27
Кнопка «Да» на старте показывает процент загрузки демо: сцена грузится порциями (по одному объекту, ~20 шагов) с перерисовкой между ними (fork/StartExampleModal.js). Самая длинная блокировка потока ~0.15 с вместо нескольких секунд; полное время загрузки немного больше (~+1 с в тестовом окружении).

## v28
Освещение (vendor patch 8, mesh.fragment.shaded): к единственному мировому свету добавлена слабая подсветка от камеры и фон поднят с 5% до 20% — раньше всё, что отвернулось от света (мышь при вращении, срезы сыра), становилось почти чёрным. Затрагивает все затенённые поверхности.

## v29
Новый пример «Torus and Klein bottle» (Examples): квадрат сворачивается в цилиндр (t 0..1), затем изгибается в тор (kl=0) или бутылку Клейна (kl=1; сечение трубки превращается в «восьмёрку» и поворачивается на пол-оборота). Две склеиваемые стороны отмечены рядами точек (большие — v=π, маленькие — v=−π): у тора внутри и снаружи цвета совпадают, у Клейна — нет. Генератор: tools/make_torus_klein.py. Сцены лежат в demos/; tools/embed_examples.py добавляет сцену в список Examples (tools/template.html).


## v30 — slider pause / ping-pong, new torus & classic Klein bottle
- Slider animation settings (popover next to play): "Back and forth" (`pingPong`) and "Pause at the ends, s" (`endDelay`, default 0). Engine: `services/animationEngine.js`; UI: `VariableSlider/components/AnimationControls.js`.
- Examples live in `demos/`: `torus_fold.math3d.json` (tools/make_torus.py), `klein_bottle.math3d.json` (classic "neck through the wall", tools/make_klein.py, tuned staged schedule). Use plain `sm\left(..\right)` names in generated LaTeX, not `\mathrm{}`.
- Re-embed: `python3 tools/embed_examples.py demos/<file>`; then build + `tools/build_standalone.py`.

## v31 — eigen / singular functions, linear-map example
- `client/src/utils/mathjs/linalg.js` (pure JS, no deps): `eigvals eigvalsim eigvecs svdvals svdU svdV` (3x3; SVD also for 2x2/4x4), registered in `extra.js`, operator names in `preprocessMathQuill.js` and `MathInput.js` (autoOperatorNames), documented in `help.html` (EN/UA).
  Order: eigenvalues by decreasing modulus; complex pair -> NaN eigenvector columns (also missing vectors of defective matrices); singular values descending; sign: largest component of each eigenvector / right singular vector is positive.
- Tests against numpy: `tools/linalg_test/` (`ltest.mjs` reads /tmp/claude-0/cases.json written by numpy, `cmp.py` compares; 360 matrices incl. singular, symmetric, repeated, defective, complex: 0 failures).
- Example `demos/linear_transform.math3d.json` (tools/make_linear.py): sphere -> ellipsoid, slider t blends I into M (ping-pong), warm = eigen lines, cool = singular axes. Scene metadata sets `indexBase: 0` (matrix elements `P_{0,k}`).
- Matrix UI fix (template.html CSS): `.mq-mtx-grid` uses `max-content` columns, so the closing bracket no longer lands in the middle of a long formula.
- Ukrainian texts of the torus / Klein / linear scenes added to `fork/examplesUk.json`.
- v31.1: at t=0 the matrix is the identity and every direction is singular, so the ellipsoid axes sat on x/y/z and jumped when t left 0. The singular functions now take `Ms` (t clamped to >= 0.003), which gives the limit axes (eigenvectors of the symmetric part of M-I).
- v31.2: fix in `services/animationEngine.js` `buildPlan`: the per-frame scope now defines `_ib` (index base from the scene metadata) and treats `x_k=[...]`/`\matrix` declarations like the main scope. Before, the animated frame evaluated `sgm_{0}`, `EV_{0,k}` etc. with the wrong index base / array declaration, so lines and points of the linear-map example did not follow the slider while it was animating (only when moved by hand).

## v33 — drop example, cube/cylinder switch
- `demos/drop_split.math3d.json` (tools/make_drop.py; not embedded in the Examples list): Cassini ovals rotated about z, r^2 = sqrt(1+4d^2 z^2) - z^2 - d^2, NaN where negative (gap between the two drops). Slider d 0..1.6 (ping-pong).
- linear_transform: slider `sh` (step 1) switches a cube and a cylinder transformed by Mt (calculatedVisibility `sh>0.5`).
- v33.2: two switches (kub, cyl) instead of one (sh); each slider needs an entry in sliderValues or the app crashes on load.
- v33.3: slider property `isToggle` (VariableSlider): shown as an on/off switch (value 0/1). Slider rows have a small "switch" link, toggle rows a "slider" link. linear_transform uses it for kub / cyl.
- v33.4: the slider is unchanged again (isToggle removed); kub / cyl in linear_transform are the stock BOOLEAN_VARIABLE objects (Add Object > toggle switch), used directly as calculatedVisibility.
