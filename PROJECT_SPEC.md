# Layout Generator — Product Specification

## Vision

Layout Generator — веб-приложение для автоматической генерации редакционных, журнальных, постерных и брендовых макетов на основе загруженного контента и заданных правил композиции.

Основная цель — ускорить поиск композиционных решений для дизайнеров, арт-директоров, редакторов и бренд-команд.

---

# User Flow

## Сценарий пользователя

1. Создать новый документ.
2. Выбрать формат документа.
3. Настроить сетку.
4. Настроить типографическую систему.
5. Загрузить контент.
6. Нажать Randomize.
7. Получить вариант макета.
8. Зафиксировать понравившиеся элементы.
9. Сгенерировать новые варианты.
10. Экспортировать результат.

---

# Контент

## Текстовые блоки

- Headline
- Subheadline
- Body Text
- Caption
- Quote
- Number

## Графические блоки

- Image
- Logo
- Shape
- Background Image

---

# Формат документа

## Предустановки

- A6
- A5
- A4
- A3
- Letter
- Tabloid
- Square
- Instagram Post
- Instagram Story
- Poster

## Пользовательский формат

- Width
- Height
- Единицы: px / mm / cm

## Ориентация

- Portrait
- Landscape

---

# Сетка

## Колонки

- 4
- 6
- 8
- 12
- 16
- 24
- Custom

## Параметры

- Margins
- Gutters
- Baseline Grid

## Видимость

- Show Grid
- Hide Grid

---

# Типографика

## Шкалы

### Fibonacci

8, 13, 21, 34, 55, 89, 144

### Golden Ratio

### Major Third

### Custom Scale

## Настройки текста

- Font Family
- Font Size
- Line Height
- Letter Spacing
- Font Weight
- Alignment

## Автоматическая система

Пример:

- Caption → 13
- Body → 21
- Subheadline → 34
- Headline → 55

Line Height рассчитывается автоматически.

---

# Цветовая система

## Цвет страницы

Любой цвет через Color Picker.

## Цвет текста

Отдельно для:

- Headline
- Subheadline
- Body
- Caption

## Обработка изображений

- Original
- Grayscale
- Duotone
- Tint

---

# Layout Engine

## Randomize

Создает новый вариант макета.

## Ограничения

- Соблюдение границ страницы
- Соблюдение сетки
- Отсутствие пересечений элементов
- Сохранение читаемости текста

## Настройки диапазонов

Для каждого элемента:

- Minimum Columns
- Maximum Columns

## Автоматическое позиционирование

- Start Column
- Span Columns
- Vertical Position

---

# Стили генерации

- Swiss
- Editorial
- Poster
- Minimal
- Brutalist

---

# Блокировка элементов

Для каждого элемента:

- Lock Position
- Lock Size
- Lock Style
- Lock Color

---

# Изображения

## Режимы

- Fit
- Fill
- Crop

## Масштабирование

- Manual
- Automatic

---

# История

- Последние 20 вариантов
- Undo
- Redo

---

# Экспорт

- PNG
- JPG
- PDF

Качество:

- Web
- Print (300 DPI)

---

# MVP v1

Первая рабочая версия должна включать:

- A4
- 12-column grid
- Headline
- Body Text
- One Image
- Fibonacci Scale
- Randomize
- Lock Position
- PNG Export

---

# Future Versions

## V2

- SVG Export
- Multiple Pages
- Templates

## V3

- Figma Export
- IDML Export
- AI Layout Scoring
- AI Typography Suggestions
