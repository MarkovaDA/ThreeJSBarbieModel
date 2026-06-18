# ThreeJSBarbieModel

Интерактивная 3D-сцена на **Three.js** и **Vite**: освещение, подиум, загрузка персонажа в формате GLB и вращение камеры мышью.

Репозиторий: [github.com/DaryaMarkova/ThreeJSBarbieModel](https://github.com/DaryaMarkova/ThreeJSBarbieModel)

## Возможности

- Сцена с туманом, полом и белым подиумом
- Несколько источников света (ambient, hemisphere, directional, fill, point) и мягкие тени
- Загрузка 3D-модели через `GLTFLoader`
- Автоматическая подгонка модели по высоте и центрирование на подиуме
- Статичная поза персонажа (без автоповорота и без проигрывания анимации)
- Переключение модели через параметр URL `?model=`
- Запасная заглушка (розовая капсула), если GLB не загрузился

## Требования

- [Node.js](https://nodejs.org/) 18+ (рекомендуется LTS)
- npm

## Быстрый старт

```bash
git clone https://github.com/DaryaMarkova/ThreeJSBarbieModel.git
cd ThreeJSBarbieModel
npm install
npm run dev
```

Откройте в браузере: **http://localhost:5173/**

## Деплой (GitHub Pages)

Публичный URL: **https://markovada.github.io/ThreeJSBarbieModel/**

Деплой запускается автоматически при push в ветку `master` (или `main`) через GitHub Actions.

Первый раз в настройках репозитория включите Pages: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### Другие команды

```bash
npm run build    # production-сборка в dist/
npm run preview  # предпросмотр собранной версии
```

## Модели

| Ключ `?model=` | Файл | Описание |
|----------------|------|----------|
| `barbie_silkstone` (по умолчанию) | `public/models/silkstone_barbie_doll_rigged.glb` | Silkstone Barbie Doll Rigged |
| `barbie` | `public/models/walking_barbie_with_riggle.glb` | Barbie с ходьбой (Mixamo) |
| `barbie_scan` | `public/models/barbie__doll.glb` | Barbie // Doll — статичный скан |
| `animated` | `public/models/quaternius_animated_woman.glb` | Animated Woman (Quaternius, CC0) |
| `animated2` | `public/models/quaternius_animated_woman_v2.glb` | Второй вариант Animated Woman |
| `dress` | `public/models/woman.glb` | Woman in Dress (Quaternius) |

Примеры:

- http://localhost:5173/ — Silkstone Barbie (по умолчанию)
- http://localhost:5173/?model=barbie — Barbie с ходьбой (Mixamo)
- http://localhost:5173/?model=animated
- http://localhost:5173/?model=dress
- http://localhost:5173/?walk=0 — Barbie без анимации (стоит на месте)
- http://localhost:5173/?static=1 — то же, что `walk=0`

### Как добавить модель Barbie

**По умолчанию (риггед):** [Silkstone Barbie Doll Rigged](https://sketchfab.com/3d-models/silkstone-barbie-doll-rigged-6bee3fd2a37f4cee98b5ed7174c81692)

1. Скачайте `.glb` и положите в проект:

   ```
   public/models/silkstone_barbie_doll_rigged.glb
   ```

2. Перезапустите dev-сервер или обновите страницу (`Ctrl+F5`).

**FBX для Mixamo (уже в репозитории / папке `public/models/`):**

| Файл | Назначение |
|------|------------|
| `silkstone_barbie_doll_rigged.fbx` | С ригом (Mixamo часто не примет — *unable to map skeleton*) |
| `silkstone_barbie_doll_rigged_mesh_only.fbx` | **Только меш** — загружайте этот на Mixamo → Walking → скачайте GLB обратно |

Пересоздать FBX из GLB (нужен установленный Blender):

```bash
"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" --background --python scripts/glb_to_fbx.py -- public/models/silkstone_barbie_doll_rigged.glb public/models
```

Статичный скан (без ходьбы): [Barbie // Doll](https://sketchfab.com/3d-models/barbie-doll-0baac72e6e8b47619adbd2a1d699dc33) → `public/models/barbie__doll.glb`, в сцене: `?model=barbie_scan`.

Альтернативные модели Quaternius можно взять на [Poly Pizza](https://poly.pizza/) (часто **CC0**).

## Архитектура (классовый подход)

Сцена собирается в `App` как конструктор из отдельных модулей:

| Класс | Файл | Назначение |
|-------|------|------------|
| `App` | `src/App.js` | Сборка всех частей и цикл рендера |
| `AppScene` | `src/scene/AppScene.js` | `THREE.Scene`, фон, туман |
| `CameraSystem` | `src/scene/CameraSystem.js` | Камера и `OrbitControls` |
| `RendererSystem` | `src/scene/RendererSystem.js` | WebGL-рендерер |
| `LightingSystem` | `src/scene/LightingSystem.js` | Все источники света |
| `Stage` | `src/scene/Stage.js` | Пол и подиум |
| `CharacterManager` | `src/character/CharacterManager.js` | Загрузка GLB, подгонка, фиксация позиции |

Точка входа — `src/main.js` (создаёт `App` и вызывает `start()`).

## Структура проекта

```
ThreeJSBarbieModel/
├── index.html
├── package.json
├── public/
│   └── models/
├── src/
│   ├── main.js
│   ├── App.js
│   ├── scene/
│   │   ├── AppScene.js
│   │   ├── CameraSystem.js
│   │   ├── RendererSystem.js
│   │   ├── LightingSystem.js
│   │   └── Stage.js
│   └── character/
│       └── CharacterManager.js
└── README.md
```

## Управление

- **ЛКМ + движение мыши** — вращение камеры вокруг сцены
- **Колёсико** — приближение / отдаление

## Стек

- [Three.js](https://threejs.org/) ^0.176
- [Vite](https://vite.dev/) ^6.3
- `OrbitControls`, `GLTFLoader` (модули из `three/addons`)

## Примечания

- Крупные `.glb` могут не попадать в репозиторий — их нужно добавить локально в `public/models/`.
- Смена «платья» только перекраской материалов в коде работает ограниченно; для новой геометрии одежды удобнее править модель в Blender и снова экспортировать GLB.

## Лицензия

Код проекта — по усмотрению автора репозитория.  
3D-модели распространяются по **своим** лицензиям (Sketchfab, Poly Pizza и т.д.) — проверяйте условия перед коммерческим использованием.
