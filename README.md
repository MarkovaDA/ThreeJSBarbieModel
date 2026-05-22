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

### Другие команды

```bash
npm run build    # production-сборка в dist/
npm run preview  # предпросмотр собранной версии
```

## Модели

| Ключ `?model=` | Файл | Описание |
|----------------|------|----------|
| `barbie` (по умолчанию) | `public/models/barbie__doll.glb` | Barbie // Doll (скачивается вручную) |
| `animated` | `public/models/quaternius_animated_woman.glb` | Animated Woman (Quaternius, CC0) |
| `animated2` | `public/models/quaternius_animated_woman_v2.glb` | Второй вариант Animated Woman |
| `dress` | `public/models/woman.glb` | Woman in Dress (Quaternius) |

Примеры:

- http://localhost:5173/
- http://localhost:5173/?model=animated
- http://localhost:5173/?model=dress

### Как добавить Barbie // Doll

1. Скачайте модель со [Sketchfab — Barbie // Doll](https://sketchfab.com/3d-models/barbie-doll-0baac72e6e8b47619adbd2a1d699dc33) (лицензия **CC BY** — укажите автора при публикации).
2. Экспортируйте или извлеките из архива файл `.glb`.
3. Положите его в проект:

   ```
   public/models/barbie__doll.glb
   ```

4. Перезапустите dev-сервер или обновите страницу (`Ctrl+F5`).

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
