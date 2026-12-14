# math3d (fork)

A fork of [math3d-react](https://github.com/ChristopherChudzicki/math3d-react), a 3D math sandbox.
It builds into **one self-contained `math3d.html`** that opens straight from disk, no server needed.

[Українська версія](#math3d-форк)

## Differences from the original

### Math
- **Matrices and column vectors** (3×3 and 3×1): `Ctrl+M` or the **Matrices** menu; products `M·v`, `A·B`.
- **Cross product** `a × b` (**Matrices** menu). Use `·` for ordinary multiplication.
- **Indices**: `x[0]`, `x_k`, `M_{i,j}`, counted from 0 or 1 (Settings; saved with the scene).
  A subscript of two or more letters (`V_{iso}`) is part of the name.
- **`list(expression, k, n)`**: an array of `n` values of the expression.
- **`if(condition, a, b)`**. Where a surface is undefined, its grid is clipped along the boundary.

### Objects
- **Implicit surfaces** (marching cubes, smoothing, color maps, grid lines).
- **Vector fields**: arrows, field lines, cross-section, heat map, auto-seeding.
- **Line segments**: besides one polyline, a Line takes an array of polylines of equal length,
  e.g. `[[p₁,q₁],[p₂,q₂]]` or `list([p, q_k], k, 3)`.
- Arrowheads follow the curve even on thick lines.
- New objects get different colors; labels have the object's color and an adjustable size.

### Folders
- **Visibility**: the eye icon hides all graphics of a folder without changing their own settings.
- **Transformation** (**+ transform**): a 3×3 matrix `M` and a shift vector `S`;
  every graphic of the folder is drawn as `p' = M·p + S`. With a slider inside `M` or `S`
  the whole folder moves as one rigid or deformable body.
- Duplicate a folder or an object; delete a folder with its contents (one-step Undo).

### Interface
- Sliders have a `step` field, respected by the buttons and the animation.
- **Undo** (button and `Ctrl+Z`), collapsible objects, computed values of variables (optional).
- Perspective depth slider; panning is on by default.
- Scenes are files: **Open JSON** / **Save JSON**; built-in **Examples**.
- On touch screens a key bar (cursor, select, delete, copy, paste) helps to edit formulas.
- English or Ukrainian interface (**UA** / **EN** button).
- Works offline, no analytics.

## Files

| Path | What |
|---|---|
| `math3d.html` | ready-to-use build |
| `help.html` | help, English and Ukrainian (keep it next to `math3d.html`) |
| `client/` | sources (React) |
| `tools/` | page template, dependency patches, standalone builder |
| `demos/` | scenes as JSON, open them with **Open JSON** |
| `BUILD.md` | build notes and change log (Russian) |

## Build (Node 22)

    cd client
    npm ci --ignore-scripts
    python3 ../tools/apply_vendor_patches.py
    NODE_PATH=src NODE_OPTIONS=--openssl-legacy-provider CI=false GENERATE_SOURCEMAP=false npx react-scripts build
    python3 ../tools/build_standalone.py ../dist/math3d.html

## Known issues

- Cloned variables get a suffix (`a` → `a_{2}`); formulas using the old names are not rewritten.
- The corner buttons of an object with a long formula shift when it becomes active, so a click can miss.
- Some unit tests fail, as they do upstream (jest cannot import `three`).

License: that of the upstream project.

---

# math3d (форк)

Форк [math3d-react](https://github.com/ChristopherChudzicki/math3d-react), 3D-пісочниці з математики.
Збірка дає **один автономний файл `math3d.html`**, який відкривається прямо з диска, без сервера.

## Відмінності від оригіналу

### Математика
- **Матриці та вектори-стовпці** (3×3 і 3×1): `Ctrl+M` або меню **Матриці**; добутки `M·v`, `A·B`.
- **Векторний добуток** `a × b` (меню **Матриці**). Звичайне множення — `·`.
- **Індекси**: `x[0]`, `x_k`, `M_{i,j}`, з 0 або з 1 (Settings; зберігається в сцені).
  Індекс із двох і більше літер (`V_{iso}`) вважається частиною назви.
- **`list(вираз, k, n)`**: масив із `n` значень виразу.
- **`if(умова, a, b)`**. Де поверхня не визначена, сітка обрізається по межі.

### Об’єкти
- **Неявно задані поверхні** (marching cubes, згладжування, колірні карти, лінії сітки).
- **Векторні поля**: стрілки, лінії поля, переріз, теплова карта, автопосів.
- **Прямі та відрізки**: крім однієї ламаної, Line приймає масив ламаних однакової довжини,
  наприклад `[[p₁,q₁],[p₂,q₂]]` або `list([p, q_k], k, 3)`.
- Наконечники стрілок ідуть уздовж кривої навіть на товстих лініях.
- Нові об’єкти отримують різні кольори; підписи мають колір об’єкта, їхній розмір налаштовується.

### Папки
- **Видимість**: значок ока ховає всю графіку папки, не змінюючи налаштувань самих об’єктів.
- **Перетворення** (**+ transform**): матриця `M` 3×3 і вектор зсуву `S`;
  кожен графік папки малюється як `p' = M·p + S`. Якщо в `M` або `S` є слайдер,
  уся папка рухається або деформується як одне тіло.
- Клонування папки та об’єкта; видалення папки разом із вмістом (скасування одним кроком).

### Інтерфейс
- Слайдери мають поле `step`, його враховують кнопки та анімація.
- **Undo** (кнопка та `Ctrl+Z`), згортання об’єктів, обчислені значення змінних (за бажанням).
- Слайдер глибини перспективи; панорамування ввімкнене за замовчуванням.
- Сцени зберігаються у файлах: **Open JSON** / **Save JSON**; є вбудовані **Examples**.
- На сенсорних екранах є панель клавіш для редагування формул (курсор, виділення, видалення, копіювання, вставка).
- Інтерфейс англійською або українською (кнопка **UA** / **EN**).
- Працює без мережі, без аналітики.

## Файли, збірка, відомі проблеми

`math3d.html` — готова збірка, `client/` — вихідний код, `tools/` — шаблон і збирач, `demos/` — сцени,
`BUILD.md` — список змін (російською). Команди збірки та відомі проблеми — в англійській частині вище.
