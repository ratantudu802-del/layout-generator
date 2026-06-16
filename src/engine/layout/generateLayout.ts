import type { MvpDocument } from "@/entities/document/documentTypes";
import type {
  CaptionAnchor,
  LayoutBox,
  LayoutElementId,
  LayoutOrientation,
  LayoutRotation,
  LayoutVisualMode
} from "@/entities/element/elementTypes";
import {
  doBoxesOverlap,
  isBoxInsidePage,
  isLayoutValid
} from "@/engine/layout/collision";
import {
  createGridLayoutBox,
  getColumnSpanWidth
} from "@/engine/layout/gridMath";

type LayoutsByElement = Record<LayoutElementId, LayoutBox>;

export type GenerationStyle =
  | "editorial"
  | "poster"
  | "minimal"
  | "catalog"
  | "experimental";

type Archetype =
  | "poster-huge-headline"
  | "hero-image-top"
  | "hero-image-bottom"
  | "left-image-right-text"
  | "right-image-left-text"
  | "big-headline-left"
  | "big-headline-top"
  | "editorial-balance"
  | "editorial-split"
  | "poster"
  | "minimal"
  | "minimal-big-whitespace"
  | "magazine"
  | "catalog"
  | "asymmetric"
  | "full-poster"
  | "image-dominant"
  | "text-dominant"
  | "split-vertical"
  | "split-horizontal"
  | "corner-composition"
  | "diagonal-rhythm"
  | "big-white-space"
  | "catalog-card"
  | "small-image-accent"
  | "tall-body-column"
  | "wide-body-band"
  | "type-specimen"
  | "logo-led"
  | "quiet-editorial"
  | "poster-full-width-headline"
  | "poster-full-height-headline-left"
  | "poster-full-height-headline-right"
  | "poster-headline-over-image"
  | "poster-image-over-type"
  | "poster-type-image-collision"
  | "poster-vertical-spine-left"
  | "poster-vertical-spine-right"
  | "poster-wide-body-band"
  | "poster-type-specimen"
  | "poster-huge-type-crop"
  | "poster-edge-caption"
  | "poster-type-image-contrast";

type BodyDensity = "compact" | "editorial" | "longread";
type HeadlineSize = 34 | 55 | 89 | 144;
type BodyBoxMode =
  | "narrow-short"
  | "narrow-tall"
  | "medium-editorial"
  | "wide-short"
  | "wide-editorial"
  | "long-column"
  | "text-band";
type ImageMode =
  | "tiny"
  | "small"
  | "medium"
  | "wide"
  | "tall"
  | "hero-top"
  | "hero-bottom"
  | "dominant"
  | "strip-horizontal"
  | "card";
type LayoutIntensity = "calm" | "editorial" | "expressive" | "radical";
type MainAxis = "vertical" | "horizontal" | "corner" | "diagonal" | "centered";
type TextImageBalance = "text-dominant" | "image-dominant" | "balanced";

export type LayoutSignature = {
  archetype: Archetype;
  headlineSize: HeadlineSize;
  headlineAreaRatio: number;
  bodyBoxMode: BodyBoxMode;
  bodyAreaRatio: number;
  imageMode: ImageMode;
  imageAreaRatio: number;
  whitespaceRatio: number;
  mainAxis: MainAxis;
  textImageBalance: TextImageBalance;
  intensity: LayoutIntensity;
};

type Candidate = {
  generationStyle: GenerationStyle;
  archetype: Archetype;
  density: BodyDensity;
  headlineSize: HeadlineSize;
  bodyBoxMode: BodyBoxMode;
  imageMode: ImageMode;
  intensity: LayoutIntensity;
  signature: LayoutSignature;
  signatureHash: string;
  visualDistance: number;
  similarityPenalty: number;
  layouts: LayoutsByElement;
  score: number;
  imageArea: number;
  textArea: number;
  whitespaceRatio: number;
};

export type GenerateLayoutDebug = {
  seed: number;
  scheduleIndex: number;
  selectedArchetype: Archetype;
  builderUsed: string;
  candidatesGenerated: number;
  validCandidates: number;
  selectedCandidate: {
    archetype: Archetype;
    score: number;
    headlineSize: HeadlineSize;
    bodyBoxMode: BodyBoxMode;
    imageMode: ImageMode;
    intensity: LayoutIntensity;
  } | null;
  lockedElements: LayoutElementId[];
  visuallyUniqueCandidates: number;
  selectedVisualDistance: number;
  signatureHash: string;
  duplicateRejectedCount: number;
  selectedCandidateScore: number;
  similarityPenalty: number;
  repairUsed: boolean;
  universalSafeLayoutUsed: boolean;
  forcedMutationUsed: boolean;
  mutationSucceeded: boolean;
  layoutValidBeforeRepair: boolean;
  layoutValidAfterRepair: boolean;
  skipReason: string | null;
  fallbackUsed: boolean;
  reasonIfFailed: string | null;
};

export type LayoutMemoryItem = {
  layouts: LayoutsByElement;
  generationStyle?: GenerationStyle;
  archetype?: string;
  headlineSize?: HeadlineSize;
  bodyBoxMode?: BodyBoxMode;
  imageMode?: ImageMode;
  mainAxis?: MainAxis;
  textImageBalance?: TextImageBalance;
  intensity?: LayoutIntensity;
  signature?: LayoutSignature;
  signatureHash?: string;
  imageArea?: number;
  textArea?: number;
  whitespaceRatio?: number;
};

export type GenerateLayoutResult = {
  layouts: LayoutsByElement;
  seed: number;
  generationStyle: GenerationStyle;
  archetype: Archetype;
  headlineSize: HeadlineSize;
  bodyBoxMode: BodyBoxMode;
  imageMode: ImageMode;
  mainAxis: MainAxis;
  textImageBalance: TextImageBalance;
  intensity: LayoutIntensity;
  signature: LayoutSignature;
  signatureHash: string;
  imageArea: number;
  textArea: number;
  whitespaceRatio: number;
  debug: GenerateLayoutDebug;
  shouldPush: boolean;
};

export type GenerateLayoutInput = {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  lockedElementIds?: LayoutElementId[];
  seed: number;
  headlineText?: string;
  subheadlineText?: string;
  bodyText?: string;
  captionText?: string;
  hasLogo?: boolean;
  generationStyle?: GenerationStyle;
  recentLayouts?: LayoutMemoryItem[];
};

const STYLE_SCHEDULES: Record<GenerationStyle, Archetype[]> = {
  editorial: [
    "editorial-balance",
    "split-vertical",
    "magazine",
    "hero-image-top",
    "asymmetric",
    "split-horizontal",
    "hero-image-bottom"
  ],
  poster: [
    "poster-full-width-headline",
    "poster-full-height-headline-left",
    "poster-full-height-headline-right",
    "poster-headline-over-image",
    "poster-image-over-type",
    "poster-type-image-collision",
    "poster-edge-caption",
    "poster-huge-type-crop",
    "poster-vertical-spine-left",
    "poster-vertical-spine-right",
    "poster-wide-body-band",
    "poster-type-specimen"
  ],
  minimal: [
    "minimal-big-whitespace",
    "corner-composition",
    "quiet-editorial",
    "small-image-accent",
    "catalog-card"
  ],
  catalog: [
    "catalog-card",
    "image-dominant",
    "magazine",
    "hero-image-top",
    "editorial-balance"
  ],
  experimental: [
    "diagonal-rhythm",
    "asymmetric",
    "wide-body-band",
    "tall-body-column",
    "image-dominant",
    "text-dominant",
    "full-poster"
  ]
};

const BODY_DENSITIES: BodyDensity[] = ["compact", "editorial", "longread"];
const HEADLINE_SIZES: HeadlineSize[] = [34, 55, 89, 144];
const BODY_BOX_MODES: BodyBoxMode[] = [
  "narrow-short",
  "narrow-tall",
  "medium-editorial",
  "wide-short",
  "wide-editorial",
  "long-column",
  "text-band"
];
const IMAGE_MODES: ImageMode[] = [
  "tiny",
  "small",
  "medium",
  "wide",
  "tall",
  "hero-top",
  "hero-bottom",
  "dominant",
  "strip-horizontal",
  "card"
];
const LAYOUT_INTENSITIES: LayoutIntensity[] = [
  "calm",
  "editorial",
  "expressive",
  "radical"
];
const CANDIDATE_COUNT = 50;
const TOP_CANDIDATE_POOL = 20;
const MAX_GENERATION_ATTEMPTS = 100;
const MIN_VERTICAL_GAP = 32;
const ALL_ELEMENT_IDS: LayoutElementId[] = [
  "headline",
  "subheadline",
  "body",
  "caption",
  "image",
  "logo"
];

let random = Math.random;

const createSeededRandom = (seed: number) => {
  let state = seed >>> 0;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;

    return state / 4294967296;
  };
};

const DENSITY_LINES: Record<BodyDensity, [number, number]> = {
  compact: [8, 12],
  editorial: [14, 22],
  longread: [24, 36]
};

const BODY_MODE_LINES: Record<BodyBoxMode, [number, number]> = {
  "narrow-short": [8, 12],
  "narrow-tall": [24, 40],
  "medium-editorial": [16, 28],
  "wide-short": [6, 12],
  "wide-editorial": [14, 22],
  "long-column": [28, 42],
  "text-band": [4, 8]
};

const BODY_MODE_SPANS: Record<BodyBoxMode, [number, number]> = {
  "narrow-short": [4, 4],
  "narrow-tall": [4, 5],
  "medium-editorial": [5, 7],
  "wide-short": [8, 12],
  "wide-editorial": [8, 10],
  "long-column": [4, 5],
  "text-band": [10, 12]
};

const ARCHETYPE_GROUPS: Record<
  Archetype,
  "safe" | "editorial" | "poster" | "radical"
> = {
  "poster-huge-headline": "poster",
  "hero-image-top": "safe",
  "hero-image-bottom": "safe",
  "left-image-right-text": "editorial",
  "right-image-left-text": "editorial",
  "big-headline-left": "poster",
  "big-headline-top": "poster",
  "editorial-balance": "editorial",
  "editorial-split": "editorial",
  poster: "poster",
  minimal: "radical",
  "minimal-big-whitespace": "radical",
  magazine: "editorial",
  catalog: "editorial",
  asymmetric: "editorial",
  "full-poster": "radical",
  "image-dominant": "radical",
  "text-dominant": "radical",
  "split-vertical": "editorial",
  "split-horizontal": "editorial",
  "corner-composition": "radical",
  "diagonal-rhythm": "radical",
  "big-white-space": "radical",
  "catalog-card": "editorial",
  "small-image-accent": "radical",
  "tall-body-column": "editorial",
  "wide-body-band": "editorial",
  "type-specimen": "radical",
  "logo-led": "editorial",
  "quiet-editorial": "safe",
  "poster-full-width-headline": "poster",
  "poster-full-height-headline-left": "poster",
  "poster-full-height-headline-right": "poster",
  "poster-headline-over-image": "poster",
  "poster-image-over-type": "poster",
  "poster-type-image-collision": "poster",
  "poster-vertical-spine-left": "poster",
  "poster-vertical-spine-right": "poster",
  "poster-wide-body-band": "poster",
  "poster-type-specimen": "poster",
  "poster-huge-type-crop": "poster",
  "poster-edge-caption": "poster",
  "poster-type-image-contrast": "poster"
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const randomInteger = (min: number, max: number) =>
  Math.floor(random() * (max - min + 1)) + min;

const pickRandom = <Value>(values: Value[]): Value =>
  values[randomInteger(0, values.length - 1)];

const pickWeighted = <Value>(
  values: Array<{ value: Value; weight: number }>
): Value => {
  const totalWeight = values.reduce(
    (total, item) => total + Math.max(0, item.weight),
    0
  );

  if (totalWeight <= 0) {
    return values[0].value;
  }

  let cursor = random() * totalWeight;

  for (const item of values) {
    cursor -= Math.max(0, item.weight);

    if (cursor <= 0) {
      return item.value;
    }
  }

  return values[values.length - 1].value;
};

const span = (min: number, max: number) => randomInteger(min, max);

const startFor = (spanColumns: number, minStart = 1, maxEnd = 12) => {
  const maxStart = Math.max(minStart, maxEnd - spanColumns + 1);

  return randomInteger(minStart, maxStart);
};

const estimateLines = (text: string, width: number, fontSize: number) => {
  if (!text.trim()) {
    return 1;
  }

  const averageCharacterWidth = fontSize * 0.54;
  const charactersPerLine = Math.max(
    1,
    Math.floor(width / averageCharacterWidth)
  );

  return text
    .split("\n")
    .reduce(
      (count, line) =>
        count + Math.max(1, Math.ceil(line.length / charactersPerLine)),
      0
    );
};

const columnWidth = (
  document: MvpDocument,
  spanColumns: number
) => getColumnSpanWidth(document.grid, document.size.width, spanColumns);

const headlineHeight = (
  document: MvpDocument,
  text: string,
  spanColumns: number,
  preferredSize: HeadlineSize
) => {
  const lineHeight =
    preferredSize === 144
      ? 156
      : preferredSize === 89
        ? 98
        : preferredSize === 55
          ? 62
          : 40;
  const lines = estimateLines(text, columnWidth(document, spanColumns), preferredSize);
  const maxHeight =
    preferredSize === 144
      ? 610
      : preferredSize === 89
        ? 470
        : preferredSize === 55
          ? 320
          : 220;

  return clamp(lines * lineHeight + 16, lineHeight + 16, maxHeight);
};

const bodyHeight = (
  density: BodyDensity,
  preferredFontSize: 21 | 13 = 21
) => {
  const [minLines, maxLines] = DENSITY_LINES[density];
  const lines = randomInteger(minLines, maxLines);
  const lineHeight = preferredFontSize === 21 ? 26 : 17;

  return lines * lineHeight;
};

const bodySpanForMode = (mode: BodyBoxMode) => {
  const [minSpan, maxSpan] = BODY_MODE_SPANS[mode];

  return span(minSpan, maxSpan);
};

const bodyHeightForMode = (
  document: MvpDocument,
  text: string,
  spanColumns: number,
  mode: BodyBoxMode
) => {
  if (mode === "long-column") {
    return randomInteger(
      Math.round(document.size.height * 0.4),
      Math.round(document.size.height * 0.6)
    );
  }

  const [minLines, maxLines] = BODY_MODE_LINES[mode];
  const width = columnWidth(document, spanColumns);
  const estimatedAtReadableSize = estimateLines(text, width, 13);
  const lines = clamp(
    estimatedAtReadableSize + randomInteger(0, 2),
    minLines,
    maxLines
  );
  const lineHeight = 18;

  return lines * lineHeight + 10;
};

const bodyBox = (
  document: MvpDocument,
  text: string,
  mode: BodyBoxMode,
  startColumn: number,
  y: number,
  preferredSpan?: number
) => {
  const spanColumns = preferredSpan ?? bodySpanForMode(mode);
  const textColumns: 1 | 2 | 3 =
    mode === "text-band" && spanColumns >= 10
      ? 3
      : (mode === "wide-short" || mode === "wide-editorial") &&
          spanColumns >= 8
        ? 2
        : 1;

  return withBoxStyle(
    layoutBox(
      document,
      startColumn,
      spanColumns,
      y,
      bodyHeightForMode(document, text, spanColumns, mode)
    ),
    {
      textColumns,
      columnGap: document.grid.gutter,
      zIndex: 2
    }
  );
};

const layoutBox = (
  document: MvpDocument,
  startColumn: number,
  spanColumns: number,
  y: number,
  height: number
): LayoutBox =>
  createGridLayoutBox({
    grid: document.grid,
    pageSize: document.size,
    startColumn,
    spanColumns,
    y: Math.round(y),
    height: Math.round(height)
  });

const withManualGeometry = (
  box: LayoutBox,
  geometry: Partial<Pick<LayoutBox, "x" | "y" | "width" | "height">>
): LayoutBox => ({
  ...box,
  x: Math.round(geometry.x ?? box.x),
  y: Math.round(geometry.y ?? box.y),
  width: Math.round(geometry.width ?? box.width),
  height: Math.round(geometry.height ?? box.height)
});

const withBoxStyle = (
  box: LayoutBox,
  {
    rotation = 0,
    orientation = "horizontal",
    visualMode = "normal",
    allowOverlapWith,
    zIndex,
    textColumns,
    columnGap,
    captionAnchor,
    captionGap
  }: {
    rotation?: LayoutRotation;
    orientation?: LayoutOrientation;
    visualMode?: LayoutVisualMode;
    allowOverlapWith?: LayoutElementId[];
    zIndex?: number;
    textColumns?: 1 | 2 | 3;
    columnGap?: number;
    captionAnchor?: CaptionAnchor;
    captionGap?: number;
  }
): LayoutBox => ({
  ...box,
  rotation,
  orientation,
  visualMode,
  allowOverlapWith,
  zIndex,
  textColumns,
  columnGap,
  captionAnchor,
  captionGap
});

const emptyBox = (): LayoutBox => ({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  startColumn: 1,
  spanColumns: 1,
  rotation: 0,
  orientation: "horizontal",
  visualMode: "normal",
  zIndex: 2,
  textColumns: 1,
  columnGap: 16
});

const withLocks = (
  layouts: LayoutsByElement,
  currentLayouts: LayoutsByElement,
  locked: Set<LayoutElementId>
): LayoutsByElement => ({
  headline: locked.has("headline") ? currentLayouts.headline : layouts.headline,
  subheadline: layouts.subheadline.width === 0
    ? layouts.subheadline
    : locked.has("subheadline")
    ? currentLayouts.subheadline
    : layouts.subheadline,
  body: locked.has("body") ? currentLayouts.body : layouts.body,
  caption: layouts.caption.width === 0
    ? layouts.caption
    : locked.has("caption")
      ? currentLayouts.caption
      : layouts.caption,
  image: locked.has("image") ? currentLayouts.image : layouts.image,
  logo: layouts.logo.width === 0
    ? layouts.logo
    : locked.has("logo")
      ? currentLayouts.logo
      : layouts.logo
});

const createCoreLayouts = (
  document: MvpDocument,
  archetype: Archetype,
  density: BodyDensity,
  headlineText: string,
  bodyText: string,
  headlineSize: HeadlineSize,
  bodyBoxMode: BodyBoxMode,
  imageMode: ImageMode
): Pick<LayoutsByElement, "headline" | "body" | "image"> => {
  const bottom = document.size.height - document.grid.margin;
  const bodyAt = (
    startColumn: number,
    y: number,
    preferredSpan?: number,
    mode = bodyBoxMode
  ) => bodyBox(document, bodyText, mode, startColumn, y, preferredSpan);
  const imageHeightByMode = (fallbackMin: number, fallbackMax: number) => {
    if (imageMode === "tiny") {
      return randomInteger(88, 150);
    }

    if (imageMode === "small") {
      return randomInteger(120, 230);
    }

    if (imageMode === "tall") {
      return randomInteger(
        Math.round(document.size.height * 0.45),
        Math.round(document.size.height * 0.75)
      );
    }

    if (imageMode === "hero-top" || imageMode === "hero-bottom") {
      return randomInteger(
        Math.round(document.size.height * 0.35),
        Math.round(document.size.height * 0.55)
      );
    }

    if (imageMode === "dominant") {
      return randomInteger(
        Math.round(document.size.height * 0.55),
        Math.round(document.size.height * 0.75)
      );
    }

    if (imageMode === "strip-horizontal") {
      return randomInteger(
        Math.round(document.size.height * 0.18),
        Math.round(document.size.height * 0.28)
      );
    }

    if (imageMode === "card") {
      return randomInteger(250, 390);
    }

    return randomInteger(fallbackMin, fallbackMax);
  };

  if (archetype === "hero-image-top") {
    const imageSpan = span(8, 12);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      randomInteger(64, 110),
      imageHeightByMode(300, 430)
    );
    const headlineSpan = span(7, 12);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      image.y + image.height + randomInteger(42, 82),
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const bodySpan = bodySpanForMode(bodyBoxMode);
    const body = bodyAt(
      startFor(bodySpan),
      headline.y + headline.height + randomInteger(36, 72),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "hero-image-bottom") {
    const headlineSpan = span(7, 12);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(72, 140),
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const bodySpan = bodySpanForMode(bodyBoxMode);
    const body = bodyAt(
      startFor(bodySpan),
      headline.y + headline.height + randomInteger(40, 82),
      bodySpan
    );
    const imageSpan = span(7, 12);
    const imageHeight = imageHeightByMode(270, 420);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      bottom - imageHeight - randomInteger(0, 42),
      imageHeight
    );

    return { headline, body, image };
  }

  if (archetype === "left-image-right-text" || archetype === "right-image-left-text") {
    const imageSpan = span(5, 7);
    const imageStart =
      archetype === "left-image-right-text" ? 1 : 13 - imageSpan;
    const textStart =
      archetype === "left-image-right-text"
        ? imageSpan + randomInteger(2, 3)
        : 1;
    const textMaxEnd =
      archetype === "left-image-right-text" ? 12 : imageStart - 2;
    const headlineSpan = clamp(textMaxEnd - textStart + 1, 6, 8);
    const bodySpan = clamp(
      bodySpanForMode(bodyBoxMode),
      4,
      Math.max(4, headlineSpan)
    );
    const headline = layoutBox(
      document,
      textStart,
      headlineSpan,
      randomInteger(82, 170),
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const body = bodyAt(
      textStart,
      headline.y + headline.height + randomInteger(44, 92),
      bodySpan
    );
    const image = layoutBox(
      document,
      imageStart,
      imageSpan,
      randomInteger(90, 210),
      imageHeightByMode(430, 680)
    );

    return { headline, body, image };
  }

  if (archetype === "big-headline-left") {
    const headline = layoutBox(
      document,
      1,
      span(6, 7),
      randomInteger(90, 210),
      headlineHeight(document, headlineText, 7, headlineSize) +
        randomInteger(40, 100)
    );
    const image = layoutBox(
      document,
      span(7, 8),
      span(5, 6),
      randomInteger(170, 330),
      randomInteger(330, 500)
    );
    const bodySpan = bodySpanForMode(bodyBoxMode);
    const body = bodyAt(
      startFor(bodySpan),
      Math.max(headline.y + headline.height, image.y + image.height) +
        randomInteger(42, 86),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "big-headline-top") {
    const headlineSpan = span(8, 12);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(60, 120),
      headlineHeight(document, headlineText, headlineSpan, headlineSize) +
        randomInteger(20, 70)
    );
    const imageSpan = span(6, 9);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      headline.y + headline.height + randomInteger(50, 96),
      imageHeightByMode(260, 380)
    );
    const bodySpan = bodySpanForMode(bodyBoxMode);
    const body = bodyAt(
      startFor(bodySpan),
      image.y + image.height + randomInteger(40, 80),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "editorial-split") {
    const imageOnLeft = random() > 0.5;
    const image = layoutBox(
      document,
      imageOnLeft ? 1 : 6,
      7,
      randomInteger(84, 160),
      imageHeightByMode(520, 720)
    );
    const textStart = imageOnLeft ? 8 : 1;
    const headline = layoutBox(
      document,
      textStart,
      5,
      randomInteger(92, 170),
      headlineHeight(document, headlineText, 5, 34)
    );
    const body = bodyAt(
      textStart,
      headline.y + headline.height + randomInteger(44, 90),
      clamp(bodySpanForMode(bodyBoxMode), 4, 5)
    );

    return { headline, body, image };
  }

  if (archetype === "poster") {
    const headlineSpan = span(8, 12);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(90, 220),
      headlineHeight(document, headlineText, headlineSpan, headlineSize) +
        randomInteger(80, 150)
    );
    const imageSpan = span(5, 8);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      headline.y + headline.height + randomInteger(50, 110),
      imageHeightByMode(180, 300)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      startFor(bodySpan),
      image.y + image.height + randomInteger(38, 72),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "minimal") {
    const headlineSpan = span(6, 10);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(170, 330),
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(70, 140),
      bodySpan
    );
    const imageSpan = span(5, 7);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      body.y + body.height + randomInteger(70, 140),
      imageHeightByMode(170, 280)
    );

    return { headline, body, image };
  }

  if (archetype === "magazine") {
    const imageSpan = span(8, 12);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      randomInteger(90, 180),
      imageHeightByMode(430, 620)
    );
    const headlineSpan = span(6, 9);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      image.y + image.height + randomInteger(42, 86),
      headlineHeight(document, headlineText, headlineSpan, 34)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 5, 8);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(32, 64),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "catalog") {
    const imageSpan = span(5, 8);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      randomInteger(180, 360),
      imageHeightByMode(330, 480)
    );
    const headlineSpan = span(6, 9);
    const headlineY =
      image.y > document.size.height / 2 ? randomInteger(72, 140) : image.y + image.height + randomInteger(54, 100);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      headlineY,
      headlineHeight(document, headlineText, headlineSpan, 34)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(32, 66),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "full-poster" || archetype === "poster-huge-headline") {
    const headlineSpan = headlineSize === 144 ? span(10, 12) : span(8, 12);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(120, 260),
      headlineHeight(document, headlineText, headlineSpan, headlineSize) +
        randomInteger(70, 140)
    );
    const imageSpan =
      imageMode === "tiny" ? span(2, 3) : imageMode === "small" ? span(3, 5) : span(4, 6);
    const image = layoutBox(
      document,
      startFor(imageSpan),
      imageSpan,
      headline.y + headline.height + randomInteger(56, 110),
      imageHeightByMode(140, 230)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 5);
    const body = bodyAt(
      startFor(bodySpan),
      image.y + image.height + randomInteger(40, 76),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "image-dominant") {
    const image = layoutBox(
      document,
      1,
      12,
      randomInteger(58, 96),
      imageHeightByMode(610, 760)
    );
    const headlineSpan = span(5, 8);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      image.y + image.height + randomInteger(34, 64),
      headlineHeight(document, headlineText, headlineSpan, 34)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 5);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(24, 48),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "text-dominant" || archetype === "small-image-accent") {
    const headlineSpan = headlineSize >= 89 ? span(9, 12) : span(8, 12);
    const headline = layoutBox(
      document,
      1,
      headlineSpan,
      randomInteger(72, 160),
      headlineHeight(document, headlineText, headlineSpan, headlineSize) +
        randomInteger(70, 150)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 5, 9);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(44, 90),
      bodySpan
    );
    const imageSpan =
      imageMode === "tiny" ? span(2, 3) : imageMode === "small" ? span(3, 5) : span(4, 6);
    const image = layoutBox(
      document,
      startFor(imageSpan, 8, 12),
      imageSpan,
      body.y + body.height + randomInteger(40, 80),
      imageHeightByMode(120, 220)
    );

    return { headline, body, image };
  }

  if (archetype === "split-vertical") {
    const imageOnLeft = random() > 0.5;
    const image = layoutBox(
      document,
      imageOnLeft ? 1 : 7,
      6,
      document.grid.margin,
      imageHeightByMode(
        Math.round(document.size.height * 0.62),
        document.size.height - document.grid.margin * 2
      )
    );
    const textStart = imageOnLeft ? 8 : 1;
    const headline = layoutBox(
      document,
      textStart,
      5,
      randomInteger(100, 220),
      headlineHeight(document, headlineText, 5, headlineSize)
    );
    const body = bodyAt(
      textStart,
      headline.y + headline.height + randomInteger(44, 88),
      clamp(bodySpanForMode(bodyBoxMode), 4, 5)
    );

    return { headline, body, image };
  }

  if (archetype === "split-horizontal") {
    const imageFirst = random() > 0.5;
    const image = layoutBox(
      document,
      1,
      12,
      imageFirst ? document.grid.margin : randomInteger(590, 650),
      imageHeightByMode(430, 510)
    );
    const headlineSpan = span(7, 11);
    const headlineY = imageFirst
      ? image.y + image.height + randomInteger(44, 80)
      : randomInteger(70, 130);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      headlineY,
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 5, 12);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(32, 64),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "corner-composition") {
    const cornerStart = random() > 0.5 ? 1 : 7;
    const headlineSpan = span(5, 6);
    const headlineY = random() > 0.5 ? randomInteger(80, 160) : randomInteger(600, 720);
    const headline = layoutBox(
      document,
      cornerStart,
      headlineSpan,
      headlineY,
      headlineHeight(document, headlineText, headlineSpan, 34)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 5);
    const body = bodyAt(
      cornerStart,
      headline.y + headline.height + randomInteger(34, 68),
      bodySpan
    );
    const image = layoutBox(
      document,
      cornerStart,
      imageMode === "tiny" ? span(2, 3) : span(4, 5),
      body.y + body.height + randomInteger(34, 68),
      imageHeightByMode(140, 240)
    );

    return { headline, body, image };
  }

  if (archetype === "diagonal-rhythm") {
    const headline = layoutBox(
      document,
      1,
      span(6, 8),
      randomInteger(72, 140),
      headlineHeight(document, headlineText, 7, headlineSize)
    );
    const image = layoutBox(
      document,
      span(4, 6),
      span(5, 7),
      headline.y + headline.height + randomInteger(80, 140),
      imageHeightByMode(250, 380)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      span(7, 8),
      image.y + image.height + randomInteger(60, 110),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "big-white-space" || archetype === "minimal-big-whitespace") {
    const clusterY = random() > 0.5 ? randomInteger(72, 190) : randomInteger(670, 780);
    const headlineSpan = span(5, 8);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      clusterY,
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      headline.startColumn,
      headline.y + headline.height + randomInteger(36, 70),
      bodySpan
    );
    const image = layoutBox(
      document,
      headline.startColumn + randomInteger(0, 2),
      imageMode === "tiny" ? span(2, 3) : span(4, 6),
      body.y + body.height + randomInteger(36, 70),
      imageHeightByMode(120, 210)
    );

    return { headline, body, image };
  }

  if (archetype === "catalog-card") {
    const cardStart = startFor(span(5, 7));
    const imageSpan = span(5, 7);
    const image = layoutBox(
      document,
      cardStart,
      imageSpan,
      randomInteger(250, 430),
      imageHeightByMode(300, 430)
    );
    const headlineSpan = span(7, 10);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      randomInteger(72, 150),
      headlineHeight(document, headlineText, headlineSpan, 34)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 5);
    const body = bodyAt(
      cardStart,
      image.y + image.height + randomInteger(56, 92),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "type-specimen") {
    const headline = layoutBox(
      document,
      1,
      12,
      randomInteger(150, 310),
      headlineHeight(document, headlineText, 12, headlineSize) +
        randomInteger(80, 170)
    );
    const imageSpan = imageMode === "tiny" ? span(2, 3) : span(3, 4);
    const image = layoutBox(
      document,
      startFor(imageSpan, 9, 12),
      imageSpan,
      document.grid.margin,
      imageHeightByMode(120, 190)
    );
    const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, 6);
    const body = bodyAt(
      1,
      headline.y + headline.height + randomInteger(44, 84),
      bodySpan
    );

    return { headline, body, image };
  }

  if (archetype === "tall-body-column") {
    const headline = layoutBox(
      document,
      1,
      5,
      72,
      headlineHeight(document, headlineText, 5, headlineSize)
    );
    const body = bodyAt(
      1,
      headline.y + headline.height + 56,
      5,
      "long-column"
    );
    const image = layoutBox(
      document,
      7,
      6,
      randomInteger(190, 280),
      imageHeightByMode(300, 420)
    );

    return { headline, body, image };
  }

  if (archetype === "wide-body-band") {
    const headlineSpan = span(7, 10);
    const headline = layoutBox(
      document,
      startFor(headlineSpan),
      headlineSpan,
      72,
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );
    const imageSpan = span(4, 6);
    const image = layoutBox(
      document,
      startFor(imageSpan, 7, 12),
      imageSpan,
      headline.y + headline.height + 50,
      imageHeightByMode(180, 260)
    );
    const body = bodyAt(
      1,
      bottom - randomInteger(150, 190),
      12,
      "text-band"
    );

    return { headline, body, image };
  }

  if (
    archetype === "editorial-balance" ||
    archetype === "quiet-editorial" ||
    archetype === "logo-led"
  ) {
    const headline = layoutBox(
      document,
      archetype === "logo-led" ? 3 : 1,
      archetype === "logo-led" ? 7 : 6,
      archetype === "logo-led" ? 126 : 96,
      headlineHeight(
        document,
        headlineText,
        archetype === "logo-led" ? 7 : 6,
        archetype === "quiet-editorial" ? 34 : headlineSize
      )
    );
    const image = layoutBox(
      document,
      8,
      5,
      headline.y + headline.height + randomInteger(56, 92),
      imageHeightByMode(280, 380)
    );
    const body = bodyAt(
      archetype === "logo-led" ? 3 : 1,
      headline.y + headline.height + randomInteger(56, 92),
      archetype === "logo-led" ? 4 : 6,
      archetype === "quiet-editorial" ? "medium-editorial" : bodyBoxMode
    );

    return { headline, body, image };
  }

  const imageOnRight = random() > 0.5;
  const imageSpan = span(5, 7);
  const image = layoutBox(
    document,
    imageOnRight ? 13 - imageSpan : 1,
    imageSpan,
    randomInteger(110, 310),
    imageHeightByMode(300, 520)
  );
  const textStart = imageOnRight ? 1 : imageSpan + randomInteger(2, 3);
  const availableTextSpan = imageOnRight
    ? image.startColumn - 2
    : 13 - textStart;
  const headlineSpan = clamp(availableTextSpan + randomInteger(0, 2), 6, 9);
  const bodySpan = clamp(bodySpanForMode(bodyBoxMode), 4, Math.max(4, availableTextSpan));
  const headline = layoutBox(
    document,
    textStart,
    headlineSpan,
    randomInteger(80, 260),
    headlineHeight(document, headlineText, headlineSpan, headlineSize)
  );
  const body = bodyAt(
    textStart,
    headline.y + headline.height + randomInteger(44, 120),
    bodySpan
  );

  return { headline, body, image };
};

const area = (box: LayoutBox) => box.width * box.height;

const isVisibleBox = (box: LayoutBox) => box.width > 0 && box.height > 0;

const visibleBoxes = (layouts: LayoutsByElement) =>
  Object.values(layouts).filter(isVisibleBox);

const isRotatedBox = (box: LayoutBox) => (box.rotation ?? 0) !== 0;

const isPosterTypographyArchetype = (archetype: Archetype) =>
  archetype === "poster-full-width-headline" ||
  archetype === "poster-full-height-headline-left" ||
  archetype === "poster-full-height-headline-right" ||
  archetype === "poster-headline-over-image" ||
  archetype === "poster-image-over-type" ||
  archetype === "poster-type-image-collision" ||
  archetype === "poster-vertical-spine-left" ||
  archetype === "poster-vertical-spine-right" ||
  archetype === "poster-wide-body-band" ||
  archetype === "poster-type-specimen" ||
  archetype === "poster-huge-type-crop" ||
  archetype === "poster-edge-caption" ||
  archetype === "poster-type-image-contrast";

const getLayoutMetrics = (layouts: LayoutsByElement, document: MvpDocument) => {
  const pageArea = document.size.width * document.size.height;
  const imageArea = area(layouts.image);
  const textArea =
    area(layouts.headline) +
    area(layouts.subheadline) +
    area(layouts.body) +
    area(layouts.caption);
  const usedArea = imageArea + textArea + area(layouts.logo);
  const whitespaceRatio = clamp(1 - usedArea / pageArea, 0, 1);

  return {
    imageArea,
    textArea,
    whitespaceRatio
  };
};

const inferMainAxis = (
  layouts: LayoutsByElement,
  archetype: Archetype
): MainAxis => {
  if (archetype === "diagonal-rhythm") {
    return "diagonal";
  }

  if (archetype === "corner-composition" || archetype === "big-white-space") {
    return "corner";
  }

  if (
    archetype === "split-vertical" ||
    archetype === "left-image-right-text" ||
    archetype === "right-image-left-text" ||
    archetype === "editorial-split"
  ) {
    return "horizontal";
  }

  if (
    Math.abs(layouts.headline.x - layouts.image.x) < 28 &&
    Math.abs(layouts.headline.x - layouts.body.x) < 28
  ) {
    return "centered";
  }

  return "vertical";
};

const inferTextImageBalance = (
  layouts: LayoutsByElement,
  document: MvpDocument
): TextImageBalance => {
  const pageArea = document.size.width * document.size.height;
  const imageAreaRatio = area(layouts.image) / pageArea;
  const textAreaRatio =
    (area(layouts.headline) + area(layouts.subheadline) + area(layouts.body)) /
    pageArea;

  if (imageAreaRatio > textAreaRatio * 1.35) {
    return "image-dominant";
  }

  if (textAreaRatio > imageAreaRatio * 1.35) {
    return "text-dominant";
  }

  return "balanced";
};

const createSignature = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  archetype: Archetype,
  headlineSize: HeadlineSize,
  bodyBoxMode: BodyBoxMode,
  imageMode: ImageMode,
  intensity: LayoutIntensity
): LayoutSignature => {
  const pageArea = document.size.width * document.size.height;
  const metrics = getLayoutMetrics(layouts, document);

  return {
    archetype,
    headlineSize,
    headlineAreaRatio: area(layouts.headline) / pageArea,
    bodyBoxMode,
    bodyAreaRatio: area(layouts.body) / pageArea,
    imageMode,
    imageAreaRatio: area(layouts.image) / pageArea,
    whitespaceRatio: metrics.whitespaceRatio,
    mainAxis: inferMainAxis(layouts, archetype),
    textImageBalance: inferTextImageBalance(layouts, document),
    intensity
  };
};

const defaultSignature = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  archetype: Archetype
): LayoutSignature =>
  createSignature(
    layouts,
    document,
    archetype,
    55,
    "medium-editorial",
    "medium",
    "editorial"
  );

const zoneFor = (box: LayoutBox, document: MvpDocument) => {
  if (!isVisibleBox(box)) {
    return "empty";
  }

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const horizontal =
    centerX < document.size.width / 3
      ? "left"
      : centerX > (document.size.width / 3) * 2
        ? "right"
        : "center";
  const vertical =
    centerY < document.size.height / 3
      ? "top"
      : centerY > (document.size.height / 3) * 2
        ? "bottom"
        : "middle";

  return `${vertical}-${horizontal}`;
};

const areaBucket = (ratio: number) => {
  if (ratio < 0.08) {
    return "xs";
  }

  if (ratio < 0.18) {
    return "sm";
  }

  if (ratio < 0.34) {
    return "md";
  }

  if (ratio < 0.54) {
    return "lg";
  }

  return "xl";
};

const whitespaceBucket = (ratio: number) => {
  if (ratio < 0.28) {
    return "dense";
  }

  if (ratio < 0.45) {
    return "balanced";
  }

  if (ratio < 0.62) {
    return "open";
  }

  return "sparse";
};

const createSignatureHash = (
  layouts: LayoutsByElement,
  signature: LayoutSignature,
  document: MvpDocument
) =>
  [
    signature.archetype,
    `h:${zoneFor(layouts.headline, document)}:${areaBucket(signature.headlineAreaRatio)}:${signature.headlineSize}:${layouts.headline.rotation ?? 0}:${layouts.headline.visualMode ?? "normal"}:${layouts.headline.zIndex ?? 2}:${(layouts.headline.allowOverlapWith ?? []).join(",")}`,
    `s:${zoneFor(layouts.subheadline, document)}`,
    `b:${zoneFor(layouts.body, document)}:${areaBucket(signature.bodyAreaRatio)}:${signature.bodyBoxMode}:${layouts.body.textColumns ?? 1}`,
    `i:${zoneFor(layouts.image, document)}:${areaBucket(signature.imageAreaRatio)}:${signature.imageMode}:${layouts.image.zIndex ?? 1}:${(layouts.image.allowOverlapWith ?? []).join(",")}`,
    `c:${zoneFor(layouts.caption, document)}:${layouts.caption.rotation ?? 0}:${layouts.caption.visualMode ?? "normal"}:${layouts.caption.captionAnchor ?? "bottom"}`,
    `l:${zoneFor(layouts.logo, document)}`,
    `w:${whitespaceBucket(signature.whitespaceRatio)}`,
    `a:${signature.mainAxis}`,
    `bal:${signature.textImageBalance}`
  ].join("|");

const boxVisualDistance = (
  first: LayoutBox,
  second: LayoutBox,
  document: MvpDocument
) => {
  if (!isVisibleBox(first) && !isVisibleBox(second)) {
    return 0;
  }

  if (!isVisibleBox(first) || !isVisibleBox(second)) {
    return 0.75;
  }

  return (
    Math.abs(first.x - second.x) / document.size.width +
    Math.abs(first.y - second.y) / document.size.height +
    Math.abs(first.width - second.width) / document.size.width +
    Math.abs(first.height - second.height) / document.size.height +
    ((first.rotation ?? 0) === (second.rotation ?? 0) ? 0 : 0.35) +
    ((first.zIndex ?? 2) === (second.zIndex ?? 2) ? 0 : 0.12) +
    ((first.textColumns ?? 1) === (second.textColumns ?? 1) ? 0 : 0.2) +
    ((first.allowOverlapWith ?? []).join(",") ===
    (second.allowOverlapWith ?? []).join(",")
      ? 0
      : 0.2) +
    ((first.visualMode ?? "normal") === (second.visualMode ?? "normal")
      ? 0
      : 0.22)
  );
};

const visualDistanceBetween = (
  firstLayouts: LayoutsByElement,
  firstSignature: LayoutSignature,
  secondLayouts: LayoutsByElement,
  secondSignature: LayoutSignature,
  document: MvpDocument
) => {
  const elementDistance =
    (Object.keys(firstLayouts) as LayoutElementId[]).reduce(
      (total, elementId) =>
        total +
        boxVisualDistance(
          firstLayouts[elementId],
          secondLayouts[elementId],
          document
        ),
      0
    ) / 6;
  const modeDistance =
    (firstSignature.archetype === secondSignature.archetype ? 0 : 0.22) +
    (firstSignature.headlineSize === secondSignature.headlineSize ? 0 : 0.14) +
    (firstSignature.bodyBoxMode === secondSignature.bodyBoxMode ? 0 : 0.14) +
    (firstSignature.imageMode === secondSignature.imageMode ? 0 : 0.14) +
    (firstSignature.mainAxis === secondSignature.mainAxis ? 0 : 0.1) +
    (firstSignature.textImageBalance === secondSignature.textImageBalance
      ? 0
      : 0.1) +
    Math.abs(firstSignature.whitespaceRatio - secondSignature.whitespaceRatio) *
      0.85;

  return elementDistance + modeDistance;
};

const memorySignature = (
  memory: LayoutMemoryItem,
  document: MvpDocument
): LayoutSignature =>
  memory.signature ??
  defaultSignature(
    memory.layouts,
    document,
    (memory.archetype as Archetype | undefined) ?? "quiet-editorial"
  );

const candidateVisualDistance = (
  layouts: LayoutsByElement,
  signature: LayoutSignature,
  currentLayouts: LayoutsByElement,
  document: MvpDocument,
  recentLayouts: LayoutMemoryItem[]
) => {
  const currentDistance = visualDistanceBetween(
    layouts,
    signature,
    currentLayouts,
    defaultSignature(currentLayouts, document, "quiet-editorial"),
    document
  );
  const recentDistances = recentLayouts
    .slice(-10)
    .map((recent) =>
      visualDistanceBetween(
        layouts,
        signature,
        recent.layouts,
        memorySignature(recent, document),
        document
      )
    );

  return Math.min(currentDistance, ...recentDistances, Number.POSITIVE_INFINITY);
};

const signatureHashPenalty = (
  signatureHash: string,
  recentLayouts: LayoutMemoryItem[]
) => {
  if (
    recentLayouts
      .slice(-5)
      .some((recent) => recent.signatureHash === signatureHash)
  ) {
    return 1000;
  }

  if (
    recentLayouts
      .slice(-20)
      .some((recent) => recent.signatureHash === signatureHash)
  ) {
    return 280;
  }

  return 0;
};

const visualSimilarityPenalty = (visualDistance: number) => {
  if (visualDistance < 0.12) {
    return 420;
  }

  if (visualDistance < 0.24) {
    return 220;
  }

  if (visualDistance < 0.38) {
    return 90;
  }

  return 0;
};

const similarityPenaltyFor = (
  visualDistance: number,
  signatureHash: string,
  recentLayouts: LayoutMemoryItem[]
) =>
  visualSimilarityPenalty(visualDistance) +
  signatureHashPenalty(signatureHash, recentLayouts);

const selectFarthestCandidate = (candidates: Candidate[]) =>
  [...candidates].sort(
    (first, second) =>
      second.score +
      second.visualDistance * 600 -
      (first.score + first.visualDistance * 600)
  )[0];

const areLayoutsIdentical = (
  firstLayouts: LayoutsByElement,
  secondLayouts: LayoutsByElement
) =>
  ALL_ELEMENT_IDS.every((elementId) => {
    const first = firstLayouts[elementId];
    const second = secondLayouts[elementId];

    return (
      first.x === second.x &&
      first.y === second.y &&
      first.width === second.width &&
      first.height === second.height &&
      first.startColumn === second.startColumn &&
      first.spanColumns === second.spanColumns &&
      (first.rotation ?? 0) === (second.rotation ?? 0) &&
      (first.orientation ?? "horizontal") ===
        (second.orientation ?? "horizontal") &&
      (first.visualMode ?? "normal") === (second.visualMode ?? "normal") &&
      (first.zIndex ?? 0) === (second.zIndex ?? 0) &&
      (first.textColumns ?? 1) === (second.textColumns ?? 1) &&
      (first.columnGap ?? 16) === (second.columnGap ?? 16) &&
      (first.captionAnchor ?? "bottom") ===
        (second.captionAnchor ?? "bottom") &&
      (first.captionGap ?? 12) === (second.captionGap ?? 12) &&
      (first.allowOverlapWith ?? []).join(",") ===
        (second.allowOverlapWith ?? []).join(",")
    );
  });

const allMeaningfulElementsLocked = (
  currentLayouts: LayoutsByElement,
  locked: Set<LayoutElementId>
) =>
  ALL_ELEMENT_IDS.filter((elementId) => isVisibleBox(currentLayouts[elementId]))
    .every((elementId) => locked.has(elementId));

const createCandidateFromLayouts = ({
  document,
  layouts,
  currentLayouts,
  generationStyle,
  archetype,
  density,
  headlineSize,
  bodyBoxMode,
  imageMode,
  intensity,
  recentLayouts
}: {
  document: MvpDocument;
  layouts: LayoutsByElement;
  currentLayouts: LayoutsByElement;
  generationStyle: GenerationStyle;
  archetype: Archetype;
  density: BodyDensity;
  headlineSize: HeadlineSize;
  bodyBoxMode: BodyBoxMode;
  imageMode: ImageMode;
  intensity: LayoutIntensity;
  recentLayouts: LayoutMemoryItem[];
}): Candidate | null => {
  if (!isGeneratedLayoutValid(layouts, document)) {
    return null;
  }

  const signature = createSignature(
    layouts,
    document,
    archetype,
    headlineSize,
    bodyBoxMode,
    imageMode,
    intensity
  );
  const signatureHash = createSignatureHash(layouts, signature, document);
  const visualDistance = candidateVisualDistance(
    layouts,
    signature,
    currentLayouts,
    document,
    recentLayouts
  );
  const similarityPenalty = similarityPenaltyFor(
    visualDistance,
    signatureHash,
    recentLayouts
  );
  const compositionScore = scoreCandidate(
    layouts,
    signature,
    density,
    generationStyle,
    document,
    recentLayouts
  );

  return {
    generationStyle,
    archetype,
    density,
    headlineSize,
    bodyBoxMode,
    imageMode,
    intensity,
    signature,
    signatureHash,
    visualDistance,
    similarityPenalty,
    layouts,
    score: compositionScore + visualDistance * 360 - similarityPenalty,
    ...getLayoutMetrics(layouts, document)
  };
};

const firstValidBox = (
  document: MvpDocument,
  existingBoxes: LayoutBox[],
  options: LayoutBox[]
) =>
  options.find((option) =>
    isLayoutValid(
      [...existingBoxes, option].filter(isVisibleBox),
      document.size,
      0
    )
  );

const allowsIntentionalOverlap = (
  firstId: LayoutElementId,
  firstBox: LayoutBox,
  secondId: LayoutElementId,
  secondBox: LayoutBox
) =>
  ((firstId === "headline" && secondId === "image") ||
    (firstId === "image" && secondId === "headline")) &&
  ((firstBox.allowOverlapWith ?? []).includes(secondId) ||
    (secondBox.allowOverlapWith ?? []).includes(firstId));

const isGeneratedLayoutValid = (
  layouts: LayoutsByElement,
  document: MvpDocument
) => {
  const elementIds = Object.keys(layouts) as LayoutElementId[];

  if (!visibleBoxes(layouts).every((box) => isBoxInsidePage(box, document.size))) {
    return false;
  }

  for (let firstIndex = 0; firstIndex < elementIds.length; firstIndex += 1) {
    for (
      let secondIndex = firstIndex + 1;
      secondIndex < elementIds.length;
      secondIndex += 1
    ) {
      const firstId = elementIds[firstIndex];
      const secondId = elementIds[secondIndex];
      const firstBox = layouts[firstId];
      const secondBox = layouts[secondId];

      if (!isVisibleBox(firstBox) || !isVisibleBox(secondBox)) {
        continue;
      }

      const isHeadlineGroup =
        (firstId === "headline" && secondId === "subheadline") ||
        (firstId === "subheadline" && secondId === "headline");
      const isImageGroup =
        (firstId === "image" && secondId === "caption") ||
        (firstId === "caption" && secondId === "image");
      const gap = isHeadlineGroup || isImageGroup ? 0 : MIN_VERTICAL_GAP;

      if (doBoxesOverlap(firstBox, secondBox, gap)) {
        if (
          allowsIntentionalOverlap(firstId, firstBox, secondId, secondBox)
        ) {
          continue;
        }

        return false;
      }
    }
  }

  return true;
};

const createSubheadlineBox = (
  document: MvpDocument,
  headline: LayoutBox,
  existingBoxes: LayoutBox[],
  hasSubheadline: boolean
) => {
  if (!hasSubheadline) {
    return emptyBox();
  }

  const subheadlineSpan = clamp(headline.spanColumns, 4, 8);
  const subheadlineStart = clamp(headline.startColumn, 1, 13 - subheadlineSpan);
  const rightStart = headline.startColumn + headline.spanColumns + 1;
  const subheadlineOptions = [
    layoutBox(
      document,
      subheadlineStart,
      subheadlineSpan,
      headline.y + headline.height + 12,
      64
    ),
    layoutBox(
      document,
      subheadlineStart,
      subheadlineSpan,
      headline.y - 76,
      64
    ),
    ...(rightStart + 4 <= 13
      ? [layoutBox(document, rightStart, 4, headline.y, 72)]
      : [])
  ];

  return firstValidBox(document, existingBoxes, subheadlineOptions);
};

const positionSubheadlineNearHeadline = (
  document: MvpDocument,
  headline: LayoutBox,
  hasSubheadline: boolean,
  existingBoxes: LayoutBox[] = []
) => {
  if (!hasSubheadline) {
    return emptyBox();
  }

  const gap = 12;
  const spanColumns = clamp(headline.spanColumns, 4, 8);
  const startColumn = clamp(headline.startColumn, 1, 13 - spanColumns);
  const base = withBoxStyle(layoutBox(document, startColumn, spanColumns, 0, 58), {
    visualMode: "poster-label",
    zIndex: 3
  });

  if ((headline.rotation ?? 0) !== 0) {
    const sideBox = layoutBox(document, headline.startColumn <= 5 ? 4 : 5, 5, headline.y + 16, 52);
    const rightX = headline.x + headline.width + gap;
    const leftX = headline.x - sideBox.width - gap;
    const sideOptions = [
      withBoxStyle(
        withManualGeometry(sideBox, {
          x: headline.startColumn <= 5 ? rightX : leftX,
          y: headline.y + 16
        }),
        { visualMode: "poster-label", zIndex: 3 }
      ),
      withBoxStyle(
        withManualGeometry(sideBox, {
          x: headline.startColumn <= 5 ? rightX : leftX,
          y: headline.y + headline.height - sideBox.height - 16
        }),
        { visualMode: "poster-label", zIndex: 3 }
      )
    ].filter((box) => isBoxInsidePage(box, document.size));

    return (
      firstValidBox(document, existingBoxes, sideOptions) ??
      sideOptions.find((box) => isBoxInsidePage(box, document.size)) ??
      emptyBox()
    );
  }

  const below = withManualGeometry(base, {
    x: headline.x,
    y: headline.y + headline.height + gap,
    width: Math.min(base.width, headline.width)
  });
  const above = withManualGeometry(base, {
    x: headline.x,
    y: headline.y - base.height - gap,
    width: Math.min(base.width, headline.width)
  });
  const rightBase = layoutBox(document, clamp(headline.startColumn + headline.spanColumns, 1, 9), 4, headline.y, 58);
  const right = withBoxStyle(
    withManualGeometry(rightBase, {
      x: headline.x + headline.width + gap
    }),
    { visualMode: "poster-label", zIndex: 3 }
  );
  const options = [
    withBoxStyle(below, { visualMode: "poster-label", zIndex: 3 }),
    withBoxStyle(above, { visualMode: "poster-label", zIndex: 3 }),
    right
  ].filter((box) => isBoxInsidePage(box, document.size));

  return (
    firstValidBox(document, existingBoxes, options) ??
    options.find((box) => isBoxInsidePage(box, document.size)) ??
    emptyBox()
  );
};

const captionBoxForAnchor = (
  document: MvpDocument,
  image: LayoutBox,
  anchor: CaptionAnchor,
  gap = 10
): LayoutBox | null => {
  const captionSpan = clamp(image.spanColumns <= 6 ? image.spanColumns : 4, 3, 5);
  const sideSpan = image.spanColumns >= 11 ? 2 : 1;
  const bottomTopStart = clamp(image.startColumn, 1, 13 - captionSpan);
  const rightStart = image.startColumn + image.spanColumns;
  const leftStart = image.startColumn - sideSpan;
  const captionHeight = 52;
  const sideHeight = 96;

  if (anchor === "bottom") {
    const y = image.y + image.height + gap;

    if (y + captionHeight <= document.size.height - document.grid.margin) {
      return withBoxStyle(
        layoutBox(document, bottomTopStart, captionSpan, y, captionHeight),
        {
          captionAnchor: "bottom",
          captionGap: gap,
          visualMode: "caption-small-label",
          zIndex: 3
        }
      );
    }
  }

  if (anchor === "top") {
    const y = image.y - gap - captionHeight;

    if (y >= document.grid.margin) {
      return withBoxStyle(
        layoutBox(document, bottomTopStart, captionSpan, y, captionHeight),
        {
          captionAnchor: "top",
          captionGap: gap,
          visualMode: "caption-small-label",
          zIndex: 3
        }
      );
    }
  }

  if (anchor === "right" && rightStart + sideSpan <= 13) {
    const sideBox = layoutBox(document, rightStart, sideSpan, image.y, sideHeight);

    return withBoxStyle(
      withManualGeometry(sideBox, {
        x: image.x + image.width + gap
      }),
      {
        rotation: 90,
        orientation: "vertical-right",
        visualMode: "caption-vertical-edge",
        captionAnchor: "right",
        captionGap: gap,
        zIndex: 3
      }
    );
  }

  if (anchor === "left" && leftStart >= 1) {
    const sideBox = layoutBox(document, leftStart, sideSpan, image.y, sideHeight);

    return withBoxStyle(
      withManualGeometry(sideBox, {
        x: image.x - sideBox.width - gap
      }),
      {
        rotation: -90,
        orientation: "vertical-left",
        visualMode: "caption-vertical-edge",
        captionAnchor: "left",
        captionGap: gap,
        zIndex: 3
      }
    );
  }

  return null;
};

const positionCaptionNearImage = (
  document: MvpDocument,
  image: LayoutBox,
  hasCaption: boolean,
  preferredAnchor: CaptionAnchor = "bottom",
  existingBoxes: LayoutBox[] = []
) => {
  if (!hasCaption) {
    return emptyBox();
  }

  const anchors = [
    preferredAnchor,
    "bottom",
    "top",
    "right",
    "left"
  ].filter(
    (anchor, index, list): anchor is CaptionAnchor =>
      list.indexOf(anchor) === index
  );
  const options = anchors
    .map((anchor) => captionBoxForAnchor(document, image, anchor))
    .filter((box): box is LayoutBox => Boolean(box));
  const validBox = firstValidBox(document, existingBoxes, options);

  if (validBox) {
    return validBox;
  }

  return (
    options.find(
      (option) =>
        isBoxInsidePage(option, document.size) &&
        !doBoxesOverlap(option, image, 0)
    ) ?? emptyBox()
  );
};

const createCaptionBox = (
  document: MvpDocument,
  image: LayoutBox,
  existingBoxes: LayoutBox[],
  hasCaption: boolean,
  preferredAnchor: CaptionAnchor = "bottom"
) => {
  return positionCaptionNearImage(
    document,
    image,
    hasCaption,
    preferredAnchor,
    existingBoxes
  );
};

const createV11Layouts = (
  document: MvpDocument,
  core: Pick<LayoutsByElement, "headline" | "body" | "image">,
  hasSubheadline: boolean,
  hasCaption: boolean,
  hasLogo: boolean
): LayoutsByElement | null => {
  const logoWidth = columnWidth(document, 2);
  const bottom = document.size.height - document.grid.margin;
  const subheadline = createSubheadlineBox(
    document,
    core.headline,
    [core.headline, core.image],
    hasSubheadline
  );

  if (!subheadline) {
    return null;
  }

  const headlineGroupBottom = Math.max(
    core.headline.y + core.headline.height,
    subheadline.y + subheadline.height
  );
  const body =
    core.body.y < headlineGroupBottom + MIN_VERTICAL_GAP
      ? {
          ...core.body,
          y: headlineGroupBottom + MIN_VERTICAL_GAP
        }
      : core.body;
  const groupBoxes = hasSubheadline
    ? [core.headline, subheadline, body, core.image]
    : [core.headline, body, core.image];
  const caption = createCaptionBox(document, core.image, groupBoxes, hasCaption);

  if (!caption) {
    return null;
  }

  const withCaption = hasCaption ? [...groupBoxes, caption] : groupBoxes;
  const logo = hasLogo
    ? firstValidBox(document, withCaption, [
        layoutBox(document, 1, 2, document.grid.margin, 46),
        layoutBox(document, 11, 2, document.grid.margin, 46),
        layoutBox(document, 1, 2, bottom - 46, 46),
        layoutBox(document, 11, 2, bottom - 46, 46),
        {
          ...layoutBox(document, 1, 2, bottom - 46, 46),
          width: logoWidth
        }
      ])
    : emptyBox();

  if (!logo) {
    return null;
  }

  return {
    headline: { ...core.headline, zIndex: core.headline.zIndex ?? 2 },
    subheadline: { ...subheadline, zIndex: subheadline.zIndex ?? 2 },
    body: normalizeBodyBox(document, body),
    caption: { ...caption, zIndex: caption.zIndex ?? 3 },
    image: { ...core.image, zIndex: core.image.zIndex ?? 1 },
    logo: { ...logo, zIndex: logo.zIndex ?? 3 }
  };
};

const fallbackModesForArchetype = (
  archetype: Archetype,
  generationStyle: GenerationStyle = "editorial"
): Pick<
  Candidate,
  "density" | "headlineSize" | "bodyBoxMode" | "imageMode" | "intensity"
> => {
  if (generationStyle === "poster") {
    return {
      density: "compact",
      headlineSize:
        archetype === "poster-huge-headline" ||
        archetype === "type-specimen" ||
        archetype === "full-poster"
          ? 144
          : 89,
      bodyBoxMode:
        archetype === "full-poster" || archetype === "poster-huge-headline"
          ? "narrow-short"
          : "text-band",
      imageMode:
        archetype === "text-dominant" || archetype === "small-image-accent"
          ? "tiny"
          : "small",
      intensity: "radical"
    };
  }

  if (generationStyle === "minimal") {
    return {
      density: "compact",
      headlineSize: archetype === "quiet-editorial" ? 34 : 55,
      bodyBoxMode: "narrow-short",
      imageMode: archetype === "catalog-card" ? "card" : "small",
      intensity: "calm"
    };
  }

  if (generationStyle === "catalog") {
    return {
      density: "compact",
      headlineSize: archetype === "image-dominant" ? 34 : 55,
      bodyBoxMode:
        archetype === "editorial-balance"
          ? "medium-editorial"
          : "narrow-short",
      imageMode:
        archetype === "image-dominant"
          ? "dominant"
          : archetype === "hero-image-top"
            ? "wide"
            : "card",
      intensity: "editorial"
    };
  }

  if (generationStyle === "experimental") {
    return {
      density: archetype === "tall-body-column" ? "longread" : "compact",
      headlineSize:
        archetype === "image-dominant" || archetype === "wide-body-band"
          ? 55
          : 89,
      bodyBoxMode:
        archetype === "wide-body-band"
          ? "text-band"
          : archetype === "tall-body-column"
            ? "long-column"
            : "narrow-tall",
      imageMode:
        archetype === "image-dominant"
          ? "dominant"
          : archetype === "diagonal-rhythm"
            ? "medium"
            : "tiny",
      intensity: "radical"
    };
  }

  if (archetype === "poster-huge-headline" || archetype === "type-specimen") {
    return {
      density: "compact",
      headlineSize: 144,
      bodyBoxMode: "narrow-short",
      imageMode: "small",
      intensity: "radical"
    };
  }

  if (archetype === "image-dominant") {
    return {
      density: "compact",
      headlineSize: 34,
      bodyBoxMode: "narrow-short",
      imageMode: "dominant",
      intensity: "radical"
    };
  }

  if (archetype === "text-dominant" || archetype === "small-image-accent") {
    return {
      density: "editorial",
      headlineSize: 89,
      bodyBoxMode: "medium-editorial",
      imageMode: "tiny",
      intensity: "expressive"
    };
  }

  if (archetype === "split-horizontal" || archetype === "wide-body-band") {
    return {
      density: "compact",
      headlineSize: 55,
      bodyBoxMode: "text-band",
      imageMode: "strip-horizontal",
      intensity: "editorial"
    };
  }

  if (archetype === "split-vertical" || archetype === "tall-body-column") {
    return {
      density: "longread",
      headlineSize: 55,
      bodyBoxMode: "long-column",
      imageMode: "tall",
      intensity: "editorial"
    };
  }

  if (archetype === "minimal-big-whitespace" || archetype === "big-white-space") {
    return {
      density: "compact",
      headlineSize: 89,
      bodyBoxMode: "narrow-short",
      imageMode: "small",
      intensity: "radical"
    };
  }

  if (archetype === "catalog-card" || archetype === "catalog") {
    return {
      density: "compact",
      headlineSize: 34,
      bodyBoxMode: "narrow-short",
      imageMode: "card",
      intensity: "editorial"
    };
  }

  return {
    density: "editorial",
    headlineSize: archetype === "quiet-editorial" ? 34 : 55,
    bodyBoxMode: "medium-editorial",
    imageMode: "medium",
    intensity: archetype === "quiet-editorial" ? "calm" : "editorial"
  };
};

const createFallbackCoreLayouts = (
  document: MvpDocument,
  archetype: Archetype,
  headlineText: string
): Pick<LayoutsByElement, "headline" | "body" | "image"> => {
  const bottom = document.size.height - document.grid.margin;

  if (
    archetype === "poster-huge-headline" ||
    archetype === "full-poster" ||
    archetype === "poster"
  ) {
    const variant = randomInteger(0, 3);

    if (variant === 1) {
      return {
        headline: layoutBox(document, 1, 12, 280, 300),
        image: layoutBox(document, 10, 3, 760, 150),
        body: layoutBox(document, 1, 5, 780, 140)
      };
    }

    if (variant === 2) {
      return {
        headline: layoutBox(document, 1, 7, 110, 420),
        image: layoutBox(document, 8, 5, 170, 240),
        body: layoutBox(document, 8, 4, 500, 170)
      };
    }

    if (variant === 3) {
      return {
        headline: layoutBox(document, 1, 12, 80, 240),
        image: layoutBox(document, 2, 4, 630, 190),
        body: layoutBox(document, 8, 5, 640, 130)
      };
    }

    return {
      headline: layoutBox(document, 1, 12, 92, 340),
      image: layoutBox(document, 8, 5, 520, 180),
      body: layoutBox(document, 1, 5, 820, 160)
    };
  }

  if (archetype === "image-dominant") {
    const variant = randomInteger(0, 4);

    if (variant === 1) {
      return {
        image: layoutBox(document, 1, 12, 430, 560),
        headline: layoutBox(document, 1, 8, 80, 120),
        body: layoutBox(document, 1, 5, 250, 120)
      };
    }

    if (variant === 2) {
      return {
        image: layoutBox(document, 6, 7, 90, 670),
        headline: layoutBox(document, 1, 5, 120, 120),
        body: layoutBox(document, 1, 4, 320, 180)
      };
    }

    if (variant === 3) {
      return {
        image: layoutBox(document, 1, 7, 90, 670),
        headline: layoutBox(document, 8, 5, 120, 120),
        body: layoutBox(document, 8, 4, 320, 180)
      };
    }

    if (variant === 4) {
      return {
        image: layoutBox(document, 2, 10, 170, 570),
        headline: layoutBox(document, 2, 7, 810, 110),
        body: layoutBox(document, 2, 5, 970, 90)
      };
    }

    return {
      image: layoutBox(document, 1, 12, 64, 610),
      headline: layoutBox(document, 2, 8, 780, 110),
      body: layoutBox(document, 2, 5, 940, 120)
    };
  }

  if (
    archetype === "text-dominant" ||
    archetype === "small-image-accent" ||
    archetype === "type-specimen"
  ) {
    const variant = randomInteger(0, 2);

    if (variant === 1) {
      return {
        headline: layoutBox(document, 1, 8, 120, 360),
        image: layoutBox(document, 10, 3, 120, 130),
        body: layoutBox(document, 1, 5, 590, 390)
      };
    }

    if (variant === 2) {
      return {
        headline: layoutBox(document, 4, 9, 90, 360),
        image: layoutBox(document, 1, 3, 780, 130),
        body: layoutBox(document, 4, 8, 560, 180)
      };
    }

    return {
      headline: layoutBox(
        document,
        1,
        12,
        90,
        archetype === "type-specimen"
          ? 440
          : headlineHeight(document, headlineText, 12, 89) + 80
      ),
      image: layoutBox(document, 10, 3, 560, 140),
      body: layoutBox(document, 1, 7, 560, 300)
    };
  }

  if (archetype === "split-vertical") {
    const imageLeft = random() > 0.5;

    return {
      headline: layoutBox(document, imageLeft ? 8 : 1, 5, 96, 150),
      body: layoutBox(document, imageLeft ? 8 : 1, 5, 320, 390),
      image: layoutBox(document, imageLeft ? 1 : 7, 6, 82, 670)
    };
  }

  if (archetype === "split-horizontal") {
    const imageBottom = random() > 0.5;

    if (imageBottom) {
      return {
        headline: layoutBox(document, 1, 9, 80, 140),
        body: layoutBox(document, 1, 8, 270, 150),
        image: layoutBox(document, 1, 12, bottom - 360, 320)
      };
    }

    return {
      image: layoutBox(document, 1, 12, 64, 340),
      headline: layoutBox(document, 1, 9, 540, 140),
      body: layoutBox(document, 1, 9, 740, 170)
    };
  }

  if (archetype === "minimal-big-whitespace" || archetype === "big-white-space") {
    const topCluster = random() > 0.5;
    const startColumn = random() > 0.5 ? 2 : 7;

    return {
      headline: layoutBox(document, startColumn, 6, topCluster ? 120 : 620, 150),
      body: layoutBox(document, startColumn, 4, topCluster ? 340 : 840, 120),
      image: layoutBox(
        document,
        startColumn === 2 ? 9 : 2,
        4,
        topCluster ? 300 : 800,
        150
      )
    };
  }

  if (archetype === "catalog-card" || archetype === "catalog") {
    return {
      headline: layoutBox(document, 1, 8, 88, 120),
      image: layoutBox(document, 4, 6, 330, 340),
      body: layoutBox(document, 1, 4, 820, 120)
    };
  }

  if (archetype === "corner-composition") {
    return {
      headline: layoutBox(document, 7, 6, 100, 140),
      body: layoutBox(document, 7, 4, 320, 120),
      image: layoutBox(document, 7, 4, 500, 160)
    };
  }

  if (archetype === "diagonal-rhythm") {
    return {
      headline: layoutBox(document, 1, 7, 80, 150),
      image: layoutBox(document, 4, 6, 340, 270),
      body: layoutBox(document, 8, 4, 720, 150)
    };
  }

  if (archetype === "tall-body-column") {
    const startColumn = pickRandom([1, 5, 8]);
    const imageStart = startColumn === 1 ? 8 : 1;

    return {
      headline: layoutBox(document, startColumn, 5, 80, 150),
      body: layoutBox(document, startColumn, 5, 300, 560),
      image: layoutBox(document, imageStart, 5, 250, 360)
    };
  }

  if (archetype === "wide-body-band") {
    const bodyY = pickRandom([160, 520, bottom - 150]);
    const headlineY = bodyY < 260 ? 470 : 80;

    return {
      headline: layoutBox(document, 1, 9, headlineY, 140),
      image: layoutBox(document, 8, 5, bodyY < 300 ? 760 : 270, 250),
      body: layoutBox(document, 1, 12, bodyY, 110)
    };
  }

  if (archetype === "hero-image-top") {
    const imageHeight = randomInteger(300, 420);

    return {
      image: layoutBox(document, 1, 12, 64, imageHeight),
      headline: layoutBox(document, 1, 10, imageHeight + 140, 140),
      body: layoutBox(document, 1, 6, imageHeight + 350, 180)
    };
  }

  if (archetype === "hero-image-bottom") {
    const imageHeight = randomInteger(280, 390);

    return {
      headline: layoutBox(document, 1, 10, 90, 150),
      body: layoutBox(document, 1, 6, 320, 180),
      image: layoutBox(document, 1, 12, bottom - imageHeight, imageHeight)
    };
  }

  return {
    headline: layoutBox(
      document,
      archetype === "logo-led" ? 3 : 1,
      archetype === "logo-led" ? 7 : 6,
      archetype === "logo-led" ? 126 : 96,
      140
    ),
    body: layoutBox(
      document,
      archetype === "logo-led" ? 3 : 1,
      archetype === "logo-led" ? 4 : 6,
      310,
      280
    ),
    image: layoutBox(document, 8, 5, 170, 360)
  };
};

const visualWeight = (layouts: LayoutsByElement) => ({
  headline: area(layouts.headline) * 1.3,
  subheadline: area(layouts.subheadline) * 0.72,
  body: area(layouts.body) * 0.65,
  caption: area(layouts.caption) * 0.32,
  image: area(layouts.image),
  logo: area(layouts.logo) * 0.45
});

const sharedColumnScore = (layouts: LayoutsByElement) => {
  const starts = [
    layouts.headline.startColumn,
    layouts.body.startColumn,
    layouts.image.startColumn
  ];
  const ends = [
    layouts.headline.startColumn + layouts.headline.spanColumns,
    layouts.body.startColumn + layouts.body.spanColumns,
    layouts.image.startColumn + layouts.image.spanColumns
  ];

  return (new Set(starts).size < 3 ? 14 : 0) + (new Set(ends).size < 3 ? 8 : 0);
};

const whitespaceScore = (layouts: LayoutsByElement) => {
  const boxes = Object.values(layouts)
    .filter(isVisibleBox)
    .sort((a, b) => a.y - b.y);
  let score = 0;

  for (let index = 0; index < boxes.length - 1; index += 1) {
    const gap = boxes[index + 1].y - (boxes[index].y + boxes[index].height);

    if (gap >= MIN_VERTICAL_GAP && gap <= 170) {
      score += 14;
    } else if (gap < MIN_VERTICAL_GAP) {
      score -= 40;
    } else if (gap > 230) {
      score -= 10;
    }
  }

  return score;
};

const verticalDistance = (first: LayoutBox, second: LayoutBox) => {
  if (!isVisibleBox(first) || !isVisibleBox(second)) {
    return 0;
  }

  if (first.y + first.height <= second.y) {
    return second.y - (first.y + first.height);
  }

  if (second.y + second.height <= first.y) {
    return first.y - (second.y + second.height);
  }

  return 0;
};

const horizontalDistance = (first: LayoutBox, second: LayoutBox) => {
  if (!isVisibleBox(first) || !isVisibleBox(second)) {
    return 0;
  }

  if (first.x + first.width <= second.x) {
    return second.x - (first.x + first.width);
  }

  if (second.x + second.width <= first.x) {
    return first.x - (second.x + second.width);
  }

  return 0;
};

const intersectionArea = (first: LayoutBox, second: LayoutBox) => {
  if (!doBoxesOverlap(first, second, 0)) {
    return 0;
  }

  const left = Math.max(first.x, second.x);
  const right = Math.min(first.x + first.width, second.x + second.width);
  const top = Math.max(first.y, second.y);
  const bottom = Math.min(first.y + first.height, second.y + second.height);

  return Math.max(0, right - left) * Math.max(0, bottom - top);
};

const overlapRatio = (first: LayoutBox, second: LayoutBox) => {
  const denominator = Math.max(1, Math.min(area(first), area(second)));

  return intersectionArea(first, second) / denominator;
};

const hasControlledImageOverlap = (layouts: LayoutsByElement) =>
  (layouts.headline.allowOverlapWith ?? []).includes("image") ||
  (layouts.image.allowOverlapWith ?? []).some((elementId) =>
    elementId === "headline"
  );

const validatePosterLayout = (
  layouts: LayoutsByElement,
  archetype: Archetype,
  document: MvpDocument
) => {
  const issues: string[] = [];
  const contentWidth = document.size.width - document.grid.margin * 2;
  const contentHeight = document.size.height - document.grid.margin * 2;
  const captionDistance = Math.max(
    verticalDistance(layouts.image, layouts.caption),
    horizontalDistance(layouts.image, layouts.caption)
  );
  const captionOverlapsImage =
    isVisibleBox(layouts.caption) &&
    doBoxesOverlap(layouts.caption, layouts.image, 0);
  const headlineImageOverlapRatio = overlapRatio(layouts.headline, layouts.image);

  if (captionOverlapsImage) {
    issues.push("caption overlaps image");
  }

  if (isVisibleBox(layouts.caption) && captionDistance > 12) {
    issues.push(`caption detached ${Math.round(captionDistance)}px`);
  }

  if (isVisibleBox(layouts.subheadline)) {
    const subheadlineDistance = Math.max(
      verticalDistance(layouts.headline, layouts.subheadline),
      horizontalDistance(layouts.headline, layouts.subheadline)
    );

    if (subheadlineDistance > 24) {
      issues.push(`subheadline detached ${Math.round(subheadlineDistance)}px`);
    }
  }

  if (
    archetype === "poster-full-height-headline-left" ||
    archetype === "poster-full-height-headline-right"
  ) {
    const expectedLeft = archetype === "poster-full-height-headline-left";
    const nearExpectedEdge = expectedLeft
      ? layouts.headline.startColumn <= 2
      : layouts.headline.startColumn + layouts.headline.spanColumns >= 12;

    if ((layouts.headline.rotation ?? 0) === 0) {
      issues.push("full-height headline is not rotated");
    }

    if (layouts.headline.height < contentHeight * 0.8) {
      issues.push("full-height headline is too short");
    }

    if (!nearExpectedEdge) {
      issues.push("full-height headline is not near expected edge");
    }
  }

  if (
    archetype === "poster-full-width-headline" &&
    layouts.headline.width < contentWidth * 0.75
  ) {
    issues.push("full-width headline is too narrow");
  }

  if (archetype === "poster-headline-over-image") {
    if (!hasControlledImageOverlap(layouts)) {
      issues.push("headline/image overlap is not marked intentional");
    }

    if (headlineImageOverlapRatio < 0.1 || headlineImageOverlapRatio > 0.35) {
      issues.push("headline/image overlap ratio is outside 10-35%");
    }
  }

  if (archetype === "poster-image-over-type") {
    if (!hasControlledImageOverlap(layouts)) {
      issues.push("image/type overlap is not marked intentional");
    }

    if (headlineImageOverlapRatio < 0.1 || headlineImageOverlapRatio > 0.35) {
      issues.push("image/type overlap ratio is outside 10-35%");
    }
  }

  if (archetype === "poster-edge-caption") {
    const edgeCaption =
      (layouts.caption.rotation ?? 0) !== 0 ||
      layouts.caption.captionAnchor === "bottom" ||
      layouts.caption.captionAnchor === "top";

    if (!edgeCaption) {
      issues.push("edge caption is not rotated or top/bottom anchored");
    }
  }

  if (archetype === "poster-wide-body-band") {
    if ((layouts.body.textColumns ?? 1) < 2) {
      issues.push("wide body band is not multi-column");
    }

    if (layouts.body.width < contentWidth * 0.7) {
      issues.push("wide body band is too narrow");
    }
  }

  return issues;
};

const groupScore = (layouts: LayoutsByElement) => {
  let score = 0;

  if (isVisibleBox(layouts.subheadline)) {
    const headlineDistance = Math.max(
      verticalDistance(layouts.headline, layouts.subheadline),
      horizontalDistance(layouts.headline, layouts.subheadline)
    );

    score += headlineDistance <= 24 ? 28 : -60;
  }

  if (isVisibleBox(layouts.caption)) {
    const captionDistance = Math.max(
      verticalDistance(layouts.image, layouts.caption),
      horizontalDistance(layouts.image, layouts.caption)
    );

    score += captionDistance <= 12 ? 34 : -90;
  }

  return score;
};

const styleRecentLayouts = (
  recentLayouts: LayoutMemoryItem[],
  generationStyle: GenerationStyle
) =>
  recentLayouts.filter(
    (layout) => layout.generationStyle === generationStyle
  );

const scheduleIndexForStyle = (
  recentLayouts: LayoutMemoryItem[],
  generationStyle: GenerationStyle
) => {
  const styleCount = styleRecentLayouts(recentLayouts, generationStyle).length;

  return styleCount < 20 ? styleCount : -1;
};

const pickWeightedArchetype = (
  recentLayouts: LayoutMemoryItem[],
  generationStyle: GenerationStyle
) => {
  const styleArchetypes = STYLE_SCHEDULES[generationStyle];
  const recent = styleRecentLayouts(recentLayouts, generationStyle).slice(-20);
  const veryRecent = recent.slice(-5);
  const recentGroups = veryRecent.map(
    (item) => ARCHETYPE_GROUPS[item.signature?.archetype ?? (item.archetype as Archetype)]
  );

  return pickWeighted(
    styleArchetypes.map((archetype) => {
      const lastIndex = [...recent]
        .reverse()
        .findIndex((item) => (item.signature?.archetype ?? item.archetype) === archetype);
      const age = lastIndex === -1 ? 24 : lastIndex;
      const sameGroupCount = recentGroups.filter(
        (group) => group === ARCHETYPE_GROUPS[archetype]
      ).length;
      const firstCycleBoost = recent.length < 16 && lastIndex === -1 ? 16 : 1;
      const ageBoost = clamp(age + 1, 1, 18);
      const groupPenalty = sameGroupCount >= 3 ? 0.08 : sameGroupCount === 2 ? 0.25 : 1;
      const repeatPenalty = lastIndex >= 0 && lastIndex <= 4 ? 0.05 : 1;

      return {
        value: archetype,
        weight: firstCycleBoost * ageBoost * groupPenalty * repeatPenalty
      };
    })
  );
};

const selectArchetype = (
  recentLayouts: LayoutMemoryItem[],
  generationStyle: GenerationStyle
) => {
  const scheduleIndex = scheduleIndexForStyle(recentLayouts, generationStyle);
  const schedule = STYLE_SCHEDULES[generationStyle];

  return scheduleIndex >= 0
    ? schedule[scheduleIndex % schedule.length]
    : pickWeightedArchetype(recentLayouts, generationStyle);
};

const pickIntensity = (archetype: Archetype): LayoutIntensity => {
  const group = ARCHETYPE_GROUPS[archetype];

  if (group === "radical") {
    return pickWeighted([
      { value: "radical", weight: 5 },
      { value: "expressive", weight: 3 },
      { value: "editorial", weight: 1 }
    ]);
  }

  if (group === "poster") {
    return pickWeighted([
      { value: "expressive", weight: 5 },
      { value: "radical", weight: 2 },
      { value: "editorial", weight: 2 },
      { value: "calm", weight: 1 }
    ]);
  }

  if (group === "editorial") {
    return pickWeighted([
      { value: "editorial", weight: 5 },
      { value: "expressive", weight: 2 },
      { value: "calm", weight: 2 },
      { value: "radical", weight: 0.75 }
    ]);
  }

  return pickWeighted([
    { value: "calm", weight: 4 },
    { value: "editorial", weight: 3 },
    { value: "expressive", weight: 1 },
    { value: "radical", weight: 0.5 }
  ]);
};

const pickHeadlineSize = (
  archetype: Archetype,
  intensity: LayoutIntensity,
  generationStyle: GenerationStyle
): HeadlineSize => {
  if (generationStyle === "poster") {
    return pickWeighted([
      { value: 144, weight: 5 },
      { value: 89, weight: 5 },
      { value: 55, weight: 1 }
    ]);
  }

  if (generationStyle === "minimal") {
    return pickWeighted([
      { value: 34, weight: 4 },
      { value: 55, weight: 5 },
      { value: 89, weight: 1 }
    ]);
  }

  if (generationStyle === "catalog") {
    return pickWeighted([
      { value: 34, weight: 5 },
      { value: 55, weight: 4 },
      { value: 89, weight: 0.5 }
    ]);
  }

  if (generationStyle === "experimental") {
    return pickWeighted([
      { value: 144, weight: 3 },
      { value: 89, weight: 5 },
      { value: 55, weight: 3 }
    ]);
  }

  if (
    archetype === "type-specimen" ||
    archetype === "full-poster" ||
    archetype === "poster-huge-headline"
  ) {
    return pickWeighted([
      { value: 144, weight: 4 },
      { value: 89, weight: 4 },
      { value: 55, weight: 1 }
    ]);
  }

  if (
    archetype === "poster" ||
    archetype === "text-dominant" ||
    archetype === "small-image-accent"
  ) {
    return pickWeighted([
      { value: 144, weight: intensity === "radical" ? 3 : 1 },
      { value: 89, weight: 5 },
      { value: 55, weight: 3 },
      { value: 34, weight: 0.5 }
    ]);
  }

  if (
    archetype === "minimal" ||
    archetype === "big-white-space" ||
    archetype === "minimal-big-whitespace"
  ) {
    return pickWeighted([
      { value: 144, weight: 2 },
      { value: 89, weight: 2 },
      { value: 55, weight: 2 },
      { value: 34, weight: 3 }
    ]);
  }

  if (archetype === "catalog" || archetype === "catalog-card") {
    return pickWeighted([
      { value: 34, weight: 5 },
      { value: 55, weight: 4 },
      { value: 89, weight: 0.75 }
    ]);
  }

  if (ARCHETYPE_GROUPS[archetype] === "editorial") {
    return pickWeighted([
      { value: 34, weight: 2 },
      { value: 55, weight: 6 },
      { value: 89, weight: intensity === "expressive" ? 2 : 0.75 }
    ]);
  }

  return pickRandom(HEADLINE_SIZES);
};

const pickBodyBoxMode = (
  archetype: Archetype,
  intensity: LayoutIntensity,
  generationStyle: GenerationStyle
): BodyBoxMode => {
  if (generationStyle === "poster") {
    return pickWeighted([
      { value: "narrow-short", weight: 5 },
      { value: "text-band", weight: 3 },
      { value: "wide-short", weight: 1 }
    ]);
  }

  if (generationStyle === "minimal") {
    return pickWeighted([
      { value: "narrow-short", weight: 6 },
      { value: "text-band", weight: 2 },
      { value: "medium-editorial", weight: 1 }
    ]);
  }

  if (generationStyle === "catalog") {
    return pickWeighted([
      { value: "narrow-short", weight: 4 },
      { value: "medium-editorial", weight: 3 },
      { value: "wide-short", weight: 1 }
    ]);
  }

  if (generationStyle === "experimental") {
    return pickWeighted([
      { value: "narrow-tall", weight: 3 },
      { value: "text-band", weight: 3 },
      { value: "long-column", weight: 2 },
      { value: "wide-editorial", weight: 1 }
    ]);
  }

  if (archetype === "text-dominant" || archetype === "small-image-accent") {
    return pickWeighted([
      { value: "narrow-tall", weight: 3 },
      { value: "medium-editorial", weight: 3 },
      { value: "wide-editorial", weight: 2 },
      { value: "long-column", weight: 2 }
    ]);
  }

  if (archetype === "tall-body-column") {
    return pickWeighted([
      { value: "long-column", weight: 5 },
      { value: "narrow-tall", weight: 4 },
      { value: "medium-editorial", weight: 1 }
    ]);
  }

  if (archetype === "editorial-balance" || archetype === "quiet-editorial") {
    return pickWeighted([
      { value: "medium-editorial", weight: 5 },
      { value: "narrow-short", weight: 2 },
      { value: "wide-editorial", weight: 1 }
    ]);
  }

  if (archetype === "split-horizontal" || archetype === "wide-body-band") {
    return pickWeighted([
      { value: "wide-short", weight: 4 },
      { value: "text-band", weight: 4 },
      { value: "wide-editorial", weight: 2 }
    ]);
  }

  if (
    archetype === "poster" ||
    archetype === "full-poster" ||
    archetype === "poster-huge-headline" ||
    archetype === "image-dominant" ||
    archetype === "catalog" ||
    archetype === "catalog-card"
  ) {
    return pickWeighted([
      { value: "narrow-short", weight: 5 },
      { value: "wide-short", weight: 2 },
      { value: "medium-editorial", weight: 1 }
    ]);
  }

  if (
    archetype === "minimal" ||
    archetype === "big-white-space" ||
    archetype === "minimal-big-whitespace"
  ) {
    return pickWeighted([
      { value: "narrow-short", weight: 3 },
      { value: "text-band", weight: 3 },
      { value: "medium-editorial", weight: 1 }
    ]);
  }

  if (intensity === "radical") {
    return pickWeighted([
      { value: "narrow-tall", weight: 2 },
      { value: "wide-short", weight: 2 },
      { value: "long-column", weight: 2 },
      { value: "text-band", weight: 2 },
      { value: "medium-editorial", weight: 1 }
    ]);
  }

  return pickRandom(BODY_BOX_MODES);
};

const pickImageMode = (
  archetype: Archetype,
  intensity: LayoutIntensity,
  generationStyle: GenerationStyle
): ImageMode => {
  if (generationStyle === "poster") {
    return pickWeighted([
      { value: "tiny", weight: 3 },
      { value: "small", weight: 4 },
      { value: "medium", weight: 2 },
      { value: "dominant", weight: 1 }
    ]);
  }

  if (generationStyle === "minimal") {
    return pickWeighted([
      { value: "tiny", weight: 3 },
      { value: "small", weight: 4 },
      { value: "card", weight: 2 }
    ]);
  }

  if (generationStyle === "catalog") {
    return pickWeighted([
      { value: "card", weight: 4 },
      { value: "medium", weight: 3 },
      { value: "dominant", weight: 2 },
      { value: "wide", weight: 2 }
    ]);
  }

  if (generationStyle === "experimental") {
    return pickWeighted([
      { value: "tiny", weight: 3 },
      { value: "dominant", weight: 3 },
      { value: "strip-horizontal", weight: 2 },
      { value: "tall", weight: 2 },
      { value: "medium", weight: 1 }
    ]);
  }

  if (archetype === "image-dominant" || archetype === "magazine") {
    return pickWeighted([
      { value: "dominant", weight: 5 },
      { value: "hero-top", weight: 2 },
      { value: "wide", weight: 2 }
    ]);
  }

  if (archetype === "hero-image-top") {
    return pickWeighted([
      { value: "hero-top", weight: 5 },
      { value: "wide", weight: 2 },
      { value: "dominant", weight: 1 }
    ]);
  }

  if (archetype === "hero-image-bottom") {
    return pickWeighted([
      { value: "hero-bottom", weight: 5 },
      { value: "wide", weight: 2 },
      { value: "dominant", weight: 1 }
    ]);
  }

  if (archetype === "split-horizontal" || archetype === "wide-body-band") {
    return pickWeighted([
      { value: "strip-horizontal", weight: 5 },
      { value: "hero-top", weight: 2 },
      { value: "hero-bottom", weight: 2 }
    ]);
  }

  if (
    archetype === "split-vertical" ||
    archetype === "editorial-split" ||
    archetype === "tall-body-column"
  ) {
    return pickWeighted([
      { value: "tall", weight: 5 },
      { value: "medium", weight: 2 },
      { value: "dominant", weight: 1 }
    ]);
  }

  if (
    archetype === "full-poster" ||
    archetype === "poster-huge-headline" ||
    archetype === "text-dominant" ||
    archetype === "small-image-accent" ||
    archetype === "type-specimen" ||
    archetype === "corner-composition" ||
    archetype === "big-white-space" ||
    archetype === "minimal-big-whitespace"
  ) {
    return pickWeighted([
      { value: "tiny", weight: 3 },
      { value: "small", weight: 4 },
      { value: "card", weight: 2 },
      { value: "medium", weight: 1 }
    ]);
  }

  if (archetype === "catalog" || archetype === "catalog-card") {
    return pickWeighted([
      { value: "card", weight: 5 },
      { value: "small", weight: 2 },
      { value: "medium", weight: 1 }
    ]);
  }

  if (intensity === "radical") {
    return pickWeighted([
      { value: "tiny", weight: 2 },
      { value: "dominant", weight: 2 },
      { value: "strip-horizontal", weight: 2 },
      { value: "tall", weight: 2 },
      { value: "medium", weight: 1 }
    ]);
  }

  return pickRandom(IMAGE_MODES);
};

const similarity = (
  first: LayoutsByElement,
  second: LayoutsByElement,
  document: MvpDocument,
  recent?: LayoutMemoryItem,
  signature?: LayoutSignature
) => {
  const imageDelta =
    Math.abs(first.image.y - second.image.y) / 180 +
    Math.abs(first.image.startColumn - second.image.startColumn) / 4 +
    Math.abs(first.image.spanColumns - second.image.spanColumns) / 5;
  const headlineDelta =
    Math.abs(first.headline.y - second.headline.y) / 180 +
    Math.abs(first.headline.startColumn - second.headline.startColumn) / 4 +
    Math.abs(first.headline.spanColumns - second.headline.spanColumns) / 5;
  const bodyDelta =
    Math.abs(first.body.y - second.body.y) / 180 +
    Math.abs(first.body.startColumn - second.body.startColumn) / 4 +
    Math.abs(first.body.spanColumns - second.body.spanColumns) / 5;
  const firstWeights = visualWeight(first);
  const secondWeights = visualWeight(second);
  const weightDelta =
    Math.abs(firstWeights.image - secondWeights.image) / 180000 +
    Math.abs(firstWeights.headline - secondWeights.headline) / 120000 +
    Math.abs(firstWeights.body - secondWeights.body) / 120000;
  const firstMetrics = getLayoutMetrics(first, document);
  const secondMetrics = recent?.imageArea
    ? {
        imageArea: recent.imageArea,
        textArea: recent.textArea ?? getLayoutMetrics(second, document).textArea,
        whitespaceRatio:
          recent.whitespaceRatio ??
          getLayoutMetrics(second, document).whitespaceRatio
      }
    : getLayoutMetrics(second, document);
  const areaDelta =
    Math.abs(firstMetrics.imageArea - secondMetrics.imageArea) / 180000 +
    Math.abs(firstMetrics.textArea - secondMetrics.textArea) / 180000 +
    Math.abs(firstMetrics.whitespaceRatio - secondMetrics.whitespaceRatio) * 3;
  const recentSignature =
    recent?.signature ??
    defaultSignature(
      second,
      document,
      (recent?.archetype as Archetype | undefined) ?? "asymmetric"
    );
  const archetypeDelta = recentSignature.archetype === signature?.archetype ? 0 : 1.2;
  const modeDelta =
    (recentSignature.headlineSize === signature?.headlineSize ? 0 : 0.8) +
    (recentSignature.bodyBoxMode === signature?.bodyBoxMode ? 0 : 0.8) +
    (recentSignature.imageMode === signature?.imageMode ? 0 : 0.8) +
    (recentSignature.mainAxis === signature?.mainAxis ? 0 : 0.7) +
    (recentSignature.textImageBalance === signature?.textImageBalance ? 0 : 0.7) +
    (recentSignature.intensity === signature?.intensity ? 0 : 0.55);

  return (
    imageDelta +
    headlineDelta +
    bodyDelta +
    weightDelta +
    areaDelta +
    archetypeDelta +
    modeDelta
  );
};

const diversityPenalty = (
  layouts: LayoutsByElement,
  signature: LayoutSignature,
  document: MvpDocument,
  recentLayouts: LayoutMemoryItem[]
) =>
  recentLayouts.reduce((penalty, recent, index) => {
    const recentSignature =
      recent.signature ??
      defaultSignature(
        recent.layouts,
        document,
        (recent.archetype as Archetype | undefined) ?? "asymmetric"
      );
    const distance = similarity(
      layouts,
      recent.layouts,
      document,
      recent,
      signature
    );
    const recencyMultiplier = 1 + index / Math.max(1, recentLayouts.length);
    const sameArchetypePenalty =
      recentSignature.archetype === signature.archetype ? 90 : 0;
    const sameGroupPenalty =
      ARCHETYPE_GROUPS[recentSignature.archetype] ===
      ARCHETYPE_GROUPS[signature.archetype]
        ? 36
        : 0;
    const sameModePenalty =
      (recentSignature.headlineSize === signature.headlineSize ? 18 : 0) +
      (recentSignature.bodyBoxMode === signature.bodyBoxMode ? 22 : 0) +
      (recentSignature.imageMode === signature.imageMode ? 22 : 0) +
      (recentSignature.mainAxis === signature.mainAxis ? 20 : 0) +
      (recentSignature.textImageBalance === signature.textImageBalance ? 16 : 0);
    const areaSimilarityPenalty =
      Math.abs(recentSignature.imageAreaRatio - signature.imageAreaRatio) < 0.08 &&
      Math.abs(recentSignature.bodyAreaRatio - signature.bodyAreaRatio) < 0.06 &&
      Math.abs(recentSignature.whitespaceRatio - signature.whitespaceRatio) < 0.08
        ? 52
        : 0;
    const distancePenalty =
      distance < 2.4 ? 120 : distance < 3.8 ? 70 : distance < 5 ? 28 : 0;

    return (
      penalty +
      (sameArchetypePenalty +
        sameGroupPenalty +
        sameModePenalty +
        areaSimilarityPenalty +
        distancePenalty) *
        recencyMultiplier
    );
  }, 0);

const styleScore = (
  layouts: LayoutsByElement,
  signature: LayoutSignature,
  generationStyle: GenerationStyle,
  document: MvpDocument,
  density: BodyDensity
) => {
  const pageArea = document.size.width * document.size.height;
  const weights = visualWeight(layouts);
  const imageRatio = area(layouts.image) / pageArea;
  const textRatio =
    (area(layouts.headline) + area(layouts.subheadline) + area(layouts.body)) /
    pageArea;
  const whitespaceRatio = getLayoutMetrics(layouts, document).whitespaceRatio;
  const captionDistance = Math.max(
    verticalDistance(layouts.image, layouts.caption),
    horizontalDistance(layouts.image, layouts.caption)
  );
  const controlledOverlap = hasControlledImageOverlap(layouts);
  const fullHeightHeadline =
    isRotatedBox(layouts.headline) &&
    layouts.headline.height >= document.size.height * 0.72;
  const activeZones = visibleBoxes(layouts).length;
  const startColumns = [
    layouts.headline.startColumn,
    layouts.body.startColumn,
    layouts.image.startColumn
  ];
  const asymmetry =
    Math.max(...startColumns) - Math.min(...startColumns) +
    Math.abs(layouts.headline.y - layouts.image.y) / 120;

  if (generationStyle === "poster") {
    return (
      (signature.headlineSize >= 89 ? 45 : -20) +
      (layouts.headline.spanColumns === 12 ? 26 : 0) +
      (isRotatedBox(layouts.headline) ? 42 : 0) +
      (fullHeightHeadline ? 44 : 0) +
      (layouts.headline.visualMode === "poster-spine" ? 36 : 0) +
      (layouts.headline.visualMode === "poster-band" ||
      layouts.headline.visualMode === "poster-crop"
        ? 28
        : 0) +
      (controlledOverlap ? 38 : 0) +
      ((layouts.body.textColumns ?? 1) > 1 ? 28 : 0) +
      (weights.headline > weights.body * 2.4 ? 26 : -12) +
      (weights.headline > weights.image * 0.8 ? 20 : 0) +
      (signature.bodyBoxMode === "narrow-short" ||
      signature.bodyBoxMode === "text-band"
        ? 24
        : -10) +
      (isRotatedBox(layouts.caption) && captionDistance <= 16 ? 30 : 0) +
      (isVisibleBox(layouts.caption) && captionDistance > 16 ? -90 : 0) +
      (layouts.body.height <= 150 ? 18 : -14) +
      (Math.abs(weights.headline - weights.body) < 48000 ? -28 : 0) +
      (density === "compact" ? 16 : -8) +
      (whitespaceRatio >= 0.42 ? 14 : 0)
    );
  }

  if (generationStyle === "minimal") {
    return (
      (whitespaceRatio >= 0.52 ? 48 : -18) +
      (activeZones <= 5 ? 20 : -12) +
      (signature.imageMode === "tiny" ||
      signature.imageMode === "small" ||
      signature.imageMode === "card"
        ? 18
        : -10) +
      (signature.headlineSize <= 55 ? 18 : 0) +
      (layouts.logo.height <= 60 && layouts.logo.spanColumns <= 2 ? 16 : -14)
    );
  }

  if (generationStyle === "catalog") {
    return (
      (imageRatio > textRatio ? 42 : -16) +
      (signature.imageMode === "card" ||
      signature.imageMode === "medium" ||
      signature.imageMode === "dominant" ||
      signature.imageMode === "wide"
        ? 24
        : -10) +
      (isVisibleBox(layouts.caption) && captionDistance <= 16 ? 26 : -18) +
      (signature.headlineSize <= 55 ? 16 : -8) +
      (layouts.logo.height <= 60 && layouts.logo.spanColumns <= 2 ? 16 : -12)
    );
  }

  if (generationStyle === "experimental") {
    return (
      (signature.mainAxis === "diagonal" ||
      signature.mainAxis === "corner" ||
      signature.mainAxis === "horizontal"
        ? 36
        : -8) +
      (signature.headlineSize >= 89 ? 22 : 0) +
      (imageRatio < 0.12 || imageRatio > 0.42 ? 24 : -10) +
      (asymmetry >= 5 ? 24 : -8) +
      (whitespaceRatio < 0.36 || whitespaceRatio > 0.58 ? 18 : 0)
    );
  }

  return (
    (Math.abs(imageRatio - textRatio) < 0.14 ? 38 : -10) +
    (layouts.body.spanColumns >= 5 && layouts.body.spanColumns <= 8 ? 20 : -8) +
    (signature.headlineSize === 55 || signature.headlineSize === 89 ? 18 : 0) +
    (sharedColumnScore(layouts) > 0 ? 14 : 0) +
    (whitespaceRatio >= 0.34 && whitespaceRatio <= 0.58 ? 14 : -6)
  );
};

const scoreCandidate = (
  layouts: LayoutsByElement,
  signature: LayoutSignature,
  density: BodyDensity,
  generationStyle: GenerationStyle,
  document: MvpDocument,
  recentLayouts: LayoutMemoryItem[]
) => {
  const archetype = signature.archetype;
  const pageArea = document.size.width * document.size.height;
  const weights = visualWeight(layouts);
  const imageRatio = area(layouts.image) / pageArea;
  const headlineRatio = area(layouts.headline) / pageArea;
  const bodyRatio = layouts.body.height / document.size.height;
  const whitespaceRatio = getLayoutMetrics(layouts, document).whitespaceRatio;
  const allSameWidth =
    layouts.headline.spanColumns === layouts.body.spanColumns &&
    layouts.body.spanColumns === layouts.image.spanColumns;
  let score = 100;

  score += layouts.headline.spanColumns >= 6 ? 18 : -40;
  score += layouts.body.spanColumns >= 4 ? 12 : -32;
  score += layouts.body.spanColumns >= 5 && layouts.body.spanColumns <= 7 ? 14 : 0;
  score += layouts.image.spanColumns >= 5 ? 12 : -28;
  score +=
    bodyRatio > 0.48 && signature.bodyBoxMode !== "long-column" ? -18 : 8;
  score +=
    imageRatio > 0.58 &&
    archetype !== "image-dominant" &&
    signature.imageMode !== "dominant"
      ? -18
      : 8;
  score += allSameWidth ? -26 : 10;
  score += sharedColumnScore(layouts);
  score += whitespaceScore(layouts);
  score += groupScore(layouts);
  score += weights.headline > weights.subheadline ? 18 : -35;
  score += weights.subheadline > weights.body * 0.12 ? 6 : -12;
  score += weights.body > weights.caption * 2.2 ? 14 : -24;
  score += layouts.logo.spanColumns <= 2 && layouts.logo.height <= 60 ? 14 : -40;

  if (archetype === "poster" || archetype === "minimal") {
    score += weights.headline > weights.image * 0.55 ? 24 : -18;
    score += density === "compact" ? 14 : -12;
  }

  if (archetype === "full-poster" || archetype === "type-specimen") {
    score += weights.headline > weights.image * 1.2 ? 52 : -12;
    score += signature.headlineSize >= 89 ? 36 : -18;
    score += imageRatio < 0.18 ? 24 : -14;
  }

  if (archetype === "image-dominant") {
    score += imageRatio >= 0.5 && imageRatio <= 0.75 ? 70 : -20;
    score += signature.textImageBalance === "image-dominant" ? 24 : -16;
  }

  if (archetype === "text-dominant") {
    score += weights.headline > weights.image * 1.8 ? 54 : -18;
    score += signature.headlineSize >= 89 ? 30 : 0;
    score += signature.imageMode === "tiny" || signature.imageMode === "small" ? 18 : 0;
  }

  if (archetype === "big-white-space" || archetype === "corner-composition") {
    score += whitespaceRatio >= 0.45 && whitespaceRatio <= 0.75 ? 58 : -10;
  }

  if (archetype === "magazine" || archetype === "catalog") {
    score += weights.image > weights.headline ? 24 : -18;
  }

  if (archetype === "editorial-split") {
    score += layouts.image.spanColumns === 7 && layouts.body.spanColumns === 5 ? 22 : 0;
  }

  if (archetype === "split-vertical") {
    score += signature.mainAxis === "horizontal" && signature.imageMode === "tall" ? 42 : -8;
  }

  if (archetype === "split-horizontal") {
    score += signature.imageMode === "strip-horizontal" || signature.bodyBoxMode === "text-band" ? 42 : -8;
  }

  if (archetype === "catalog-card") {
    score += signature.imageMode === "card" ? 34 : -8;
    score += isVisibleBox(layouts.caption) ? 18 : 0;
  }

  if (signature.bodyBoxMode === "wide-short" || signature.bodyBoxMode === "text-band") {
    score += layouts.body.spanColumns >= 8 ? 28 : -18;
  }

  if (signature.bodyBoxMode === "narrow-tall" || signature.bodyBoxMode === "long-column") {
    score += layouts.body.spanColumns <= 5 && bodyRatio > 0.28 ? 30 : -10;
  }

  if (signature.headlineSize >= 89) {
    score += headlineRatio > 0.14 ? 22 : -12;
  }

  const diversityBonus =
    recentLayouts
      .slice(-20)
      .filter((recent) => {
        const recentSignature =
          recent.signature ??
          defaultSignature(
            recent.layouts,
            document,
            (recent.archetype as Archetype | undefined) ?? "asymmetric"
          );
        const differences = [
          recentSignature.archetype !== signature.archetype,
          recentSignature.headlineSize !== signature.headlineSize,
          recentSignature.bodyBoxMode !== signature.bodyBoxMode,
          recentSignature.imageMode !== signature.imageMode,
          recentSignature.mainAxis !== signature.mainAxis,
          recentSignature.textImageBalance !== signature.textImageBalance,
          Math.abs(recentSignature.whitespaceRatio - signature.whitespaceRatio) > 0.12
        ].filter(Boolean).length;

        return differences >= 3;
      }).length * 2;

  return (
    score +
    styleScore(layouts, signature, generationStyle, document, density) +
    diversityBonus -
    diversityPenalty(layouts, signature, document, recentLayouts.slice(-20))
  );
};

const createLockAwareCoreLayouts = ({
  document,
  baseCore,
  currentLayouts,
  locked,
  headlineText,
  bodyText,
  headlineSize,
  bodyBoxMode
}: {
  document: MvpDocument;
  baseCore: Pick<LayoutsByElement, "headline" | "body" | "image">;
  currentLayouts: LayoutsByElement;
  locked: Set<LayoutElementId>;
  headlineText: string;
  bodyText: string;
  headlineSize: HeadlineSize;
  bodyBoxMode: BodyBoxMode;
}): Pick<LayoutsByElement, "headline" | "body" | "image"> => {
  const bottom = document.size.height - document.grid.margin;

  if (locked.has("image")) {
    const image = currentLayouts.image;
    const textOnRight = image.startColumn <= 5;
    const textOnLeft = image.startColumn >= 7;
    const headlineSpan = pickRandom([4, 6, 8, 12]);
    const headlineStart = textOnRight
      ? clamp(image.startColumn + image.spanColumns + 1, 1, 13 - Math.min(5, headlineSpan))
      : textOnLeft
        ? 1
        : startFor(headlineSpan);
    const safeHeadlineSpan =
      textOnRight || textOnLeft ? clamp(13 - headlineStart, 4, 6) : headlineSpan;
    const headlineY =
      image.y > document.size.height / 2
        ? randomInteger(64, Math.max(64, image.y - 210))
        : clamp(image.y + image.height + randomInteger(48, 110), 64, bottom - 360);
    const headline = layoutBox(
      document,
      headlineStart,
      safeHeadlineSpan,
      headlineY,
      headlineHeight(document, headlineText, safeHeadlineSpan, headlineSize)
    );
    const bodySpan =
      bodyBoxMode === "text-band"
        ? 12
        : clamp(bodySpanForMode(bodyBoxMode), 4, Math.max(4, safeHeadlineSpan));
    const bodyStart = bodySpan === 12 ? 1 : headline.startColumn;
    const bodyY =
      bodyBoxMode === "text-band"
        ? pickRandom([document.grid.margin + 40, Math.round(document.size.height * 0.46), bottom - 150])
        : headline.y + headline.height + randomInteger(38, 92);
    const body = bodyBox(
      document,
      bodyText,
      bodyBoxMode,
      bodyStart,
      bodyY,
      bodySpan
    );

    return { headline, body, image };
  }

  if (locked.has("headline")) {
    const headline = currentLayouts.headline;
    const imageStart =
      headline.startColumn + headline.spanColumns <= 7
        ? 8
        : headline.startColumn >= 6
          ? 1
          : startFor(5);
    const image = layoutBox(
      document,
      imageStart,
      imageStart === 1 || imageStart === 8 ? 5 : 6,
      headline.y > document.size.height / 2 ? 120 : headline.y + headline.height + 80,
      randomInteger(210, 380)
    );
    const bodySpan = bodyBoxMode === "text-band" ? 12 : clamp(bodySpanForMode(bodyBoxMode), 4, 7);
    const body = bodyBox(
      document,
      bodyText,
      bodyBoxMode,
      bodySpan === 12 ? 1 : imageStart === 1 ? 8 : 1,
      image.y + image.height + randomInteger(42, 82),
      bodySpan
    );

    return { headline, body, image };
  }

  if (locked.has("body")) {
    const body = currentLayouts.body;
    const headlineSpan = pickRandom([6, 8, 12]);
    const headlineStart = startFor(headlineSpan);
    const headline = layoutBox(
      document,
      headlineStart,
      headlineSpan,
      body.y > document.size.height / 2 ? 72 : body.y + body.height + 64,
      headlineHeight(document, headlineText, headlineSpan, headlineSize)
    );

    return {
      headline,
      body,
      image: layoutBox(
        document,
        body.startColumn >= 6 ? 1 : 8,
        5,
        body.y > document.size.height / 2 ? 300 : 80,
        randomInteger(190, 340)
      )
    };
  }

  return baseCore;
};

const createCandidate = ({
  document,
  currentLayouts,
  locked,
  generationStyle,
  archetype,
  headlineText,
  subheadlineText,
  bodyText,
  captionText,
  hasLogo,
  recentLayouts
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  locked: Set<LayoutElementId>;
  generationStyle: GenerationStyle;
  archetype: Archetype;
  headlineText: string;
  subheadlineText: string;
  bodyText: string;
  captionText: string;
  hasLogo: boolean;
  recentLayouts: LayoutMemoryItem[];
}): Candidate | null => {
  const intensity = pickIntensity(archetype);
  const density = pickRandom(BODY_DENSITIES);
  const headlineSize = pickHeadlineSize(
    archetype,
    intensity,
    generationStyle
  );
  const bodyBoxMode = pickBodyBoxMode(archetype, intensity, generationStyle);
  const imageMode = pickImageMode(archetype, intensity, generationStyle);

  if (generationStyle === "poster" && isPosterTypographyArchetype(archetype)) {
    const generated = createScheduledSafeLayouts(
      document,
      archetype,
      subheadlineText.trim().length > 0,
      captionText.trim().length > 0,
      hasLogo
    );
    const layouts = attachPosterGroups(
      withLocks(generated, currentLayouts, locked),
      document,
      locked
    );

    if (!isGeneratedLayoutValid(layouts, document)) {
      return null;
    }

    return createCandidateFromLayouts({
      document,
      layouts,
      currentLayouts,
      generationStyle,
      archetype,
      density,
      headlineSize,
      bodyBoxMode,
      imageMode,
      intensity,
      recentLayouts
    });
  }

  const generatedCore = createLockAwareCoreLayouts({
    document,
    baseCore: createCoreLayouts(
      document,
      archetype,
      density,
      headlineText,
      bodyText,
      headlineSize,
      bodyBoxMode,
      imageMode
    ),
    currentLayouts,
    locked,
    headlineText,
    bodyText,
    headlineSize,
    bodyBoxMode
  });
  const generated = createV11Layouts(
    document,
    generatedCore,
    subheadlineText.trim().length > 0,
    captionText.trim().length > 0,
    hasLogo
  );

  if (!generated) {
    return null;
  }

  const layouts = attachPosterGroups(
    withLocks(generated, currentLayouts, locked),
    document,
    locked
  );

  if (!isGeneratedLayoutValid(layouts, document)) {
    return null;
  }

  return createCandidateFromLayouts({
    document,
    layouts,
    currentLayouts,
    generationStyle,
    archetype,
    density,
    headlineSize,
    bodyBoxMode,
    imageMode,
    intensity,
    recentLayouts
  });
};

const createFallbackCandidate = ({
  document,
  currentLayouts,
  locked,
  generationStyle,
  archetype,
  headlineText,
  subheadlineText,
  captionText,
  hasLogo,
  recentLayouts
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  locked: Set<LayoutElementId>;
  generationStyle: GenerationStyle;
  archetype: Archetype;
  headlineText: string;
  subheadlineText: string;
  captionText: string;
  hasLogo: boolean;
  recentLayouts: LayoutMemoryItem[];
}): Candidate | null => {
  const modes = fallbackModesForArchetype(archetype, generationStyle);
  const generated = createV11Layouts(
    document,
    createFallbackCoreLayouts(document, archetype, headlineText),
    subheadlineText.trim().length > 0,
    captionText.trim().length > 0,
    hasLogo
  );

  if (!generated) {
    return null;
  }

  const layouts = attachPosterGroups(
    withLocks(generated, currentLayouts, locked),
    document,
    locked
  );

  if (!isGeneratedLayoutValid(layouts, document)) {
    return null;
  }

  return createCandidateFromLayouts({
    document,
    layouts,
    currentLayouts,
    generationStyle,
    archetype,
    density: modes.density,
    headlineSize: modes.headlineSize,
    bodyBoxMode: modes.bodyBoxMode,
    imageMode: modes.imageMode,
    intensity: modes.intensity,
    recentLayouts
  });
};

const refreshLinkedOptionalBoxes = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  locked: Set<LayoutElementId>
): LayoutsByElement | null => {
  let nextLayouts = { ...layouts };

  if (isVisibleBox(nextLayouts.subheadline) && !locked.has("subheadline")) {
    const subheadline = positionSubheadlineNearHeadline(
      document,
      nextLayouts.headline,
      true,
      [
        nextLayouts.image,
        nextLayouts.body,
        nextLayouts.caption,
        nextLayouts.logo
      ].filter(isVisibleBox)
    );

    if (!isVisibleBox(subheadline)) {
      return null;
    }

    nextLayouts = {
      ...nextLayouts,
      subheadline
    };
  }

  if (isVisibleBox(nextLayouts.caption) && !locked.has("caption")) {
    const caption = positionCaptionNearImage(
      document,
      nextLayouts.image,
      true,
      nextLayouts.caption.captionAnchor ?? "bottom",
      [
        nextLayouts.headline,
        nextLayouts.subheadline,
        nextLayouts.body,
        nextLayouts.logo
      ].filter(isVisibleBox)
    );

    if (!isVisibleBox(caption)) {
      return null;
    }

    nextLayouts = {
      ...nextLayouts,
      caption
    };
  }

  return attachPosterGroups(nextLayouts, document, locked);
};

const forceMutateUnlockedElements = ({
  document,
  currentLayouts,
  baseCandidate,
  locked,
  headlineText,
  bodyText,
  recentLayouts
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  baseCandidate: Candidate;
  locked: Set<LayoutElementId>;
  headlineText: string;
  bodyText: string;
  recentLayouts: LayoutMemoryItem[];
}): Candidate | null => {
  const bottom = document.size.height - document.grid.margin;

  if (allMeaningfulElementsLocked(currentLayouts, locked)) {
    return null;
  }

  const mutationTypes = ALL_ELEMENT_IDS.filter(
    (elementId) =>
      !locked.has(elementId) &&
      (elementId === "headline" ||
        elementId === "body" ||
        elementId === "image" ||
        isVisibleBox(baseCandidate.layouts[elementId]))
  );

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const mutationType = pickRandom(mutationTypes);
    const modes = {
      density: baseCandidate.density,
      headlineSize: baseCandidate.headlineSize,
      bodyBoxMode: baseCandidate.bodyBoxMode,
      imageMode: baseCandidate.imageMode,
      intensity: baseCandidate.intensity
    };
    let layouts: LayoutsByElement = {
      headline: { ...baseCandidate.layouts.headline },
      subheadline: { ...baseCandidate.layouts.subheadline },
      body: { ...baseCandidate.layouts.body },
      caption: { ...baseCandidate.layouts.caption },
      image: { ...baseCandidate.layouts.image },
      logo: { ...baseCandidate.layouts.logo }
    };

    if (mutationType === "headline") {
      const headlineSize = pickRandom(HEADLINE_SIZES);
      const headlineSpan = pickRandom([4, 6, 8, 12]);
      const headlineStart = startFor(headlineSpan);
      const headlineY = pickRandom([
        document.grid.margin + randomInteger(0, 60),
        Math.round(document.size.height * 0.28),
        Math.round(document.size.height * 0.48),
        Math.round(document.size.height * 0.68)
      ]);

      modes.headlineSize = headlineSize;
      layouts = {
        ...layouts,
        headline: layoutBox(
          document,
          headlineStart,
          headlineSpan,
          headlineY,
          headlineHeight(document, headlineText, headlineSpan, headlineSize)
        )
      };
    }

    if (mutationType === "body") {
      const bodyBoxMode = pickRandom(BODY_BOX_MODES);
      const bodySpan =
        bodyBoxMode === "text-band" ? 12 : bodySpanForMode(bodyBoxMode);
      const bodyStart = bodySpan === 12 ? 1 : startFor(bodySpan);
      const bodyY = pickRandom([
        document.grid.margin + 80,
        Math.round(document.size.height * 0.34),
        Math.round(document.size.height * 0.55),
        bottom - randomInteger(180, 320)
      ]);

      modes.bodyBoxMode = bodyBoxMode;
      layouts = {
        ...layouts,
        body: bodyBox(
          document,
          bodyText,
          bodyBoxMode,
          bodyStart,
          bodyY,
          bodySpan
        )
      };
    }

    if (mutationType === "image") {
      const imageMode = pickRandom(IMAGE_MODES);
      const imageSpan =
        imageMode === "tiny"
          ? span(2, 3)
          : imageMode === "small" || imageMode === "card"
            ? span(3, 5)
            : imageMode === "tall"
              ? span(4, 6)
              : span(7, 12);
      const imageHeight =
        imageMode === "tiny"
          ? randomInteger(90, 150)
          : imageMode === "small"
            ? randomInteger(130, 230)
            : imageMode === "card"
              ? randomInteger(240, 360)
              : imageMode === "tall"
                ? randomInteger(430, 680)
                : imageMode === "dominant"
                  ? randomInteger(560, 740)
                  : randomInteger(240, 420);
      const imageY = pickRandom([
        document.grid.margin + randomInteger(0, 50),
        Math.round(document.size.height * 0.26),
        Math.round(document.size.height * 0.52),
        bottom - imageHeight
      ]);

      modes.imageMode = imageMode;
      layouts = {
        ...layouts,
        image: layoutBox(
          document,
          startFor(imageSpan),
          imageSpan,
          imageY,
          imageHeight
        )
      };
    }

    if (mutationType === "caption" && isVisibleBox(layouts.caption)) {
      const captionSpan = clamp(layouts.image.spanColumns <= 6 ? 3 : 4, 3, 5);
      const captionStart = clamp(
        pickRandom([
          layouts.image.startColumn,
          Math.max(1, layouts.image.startColumn - captionSpan - 1),
          Math.min(13 - captionSpan, layouts.image.startColumn + layouts.image.spanColumns + 1)
        ]),
        1,
        13 - captionSpan
      );
      const captionY = pickRandom([
        layouts.image.y + layouts.image.height + 10,
        layouts.image.y - 60,
        layouts.image.y + Math.round(layouts.image.height * 0.45)
      ]);

      layouts = {
        ...layouts,
        caption: layoutBox(document, captionStart, captionSpan, captionY, 52)
      };
    }

    if (mutationType === "subheadline" && isVisibleBox(layouts.subheadline)) {
      const subheadlineSpan = clamp(layouts.headline.spanColumns, 4, 8);
      const rightStart = layouts.headline.startColumn + layouts.headline.spanColumns + 1;
      const subheadlineStart =
        rightStart + 4 <= 13 && random() > 0.5
          ? rightStart
          : clamp(layouts.headline.startColumn, 1, 13 - subheadlineSpan);
      const subheadlineY =
        subheadlineStart === rightStart
          ? layouts.headline.y
          : random() > 0.5
            ? layouts.headline.y + layouts.headline.height + 12
            : layouts.headline.y - 76;

      layouts = {
        ...layouts,
        subheadline: layoutBox(
          document,
          subheadlineStart,
          subheadlineStart === rightStart ? 4 : subheadlineSpan,
          subheadlineY,
          64
        )
      };
    }

    if (mutationType === "logo" && isVisibleBox(layouts.logo)) {
      const logoOptions = [
        layoutBox(document, 1, 2, document.grid.margin, 46),
        layoutBox(document, 11, 2, document.grid.margin, 46),
        layoutBox(document, 1, 2, bottom - 46, 46),
        layoutBox(document, 11, 2, bottom - 46, 46)
      ];

      layouts = {
        ...layouts,
        logo: pickRandom(logoOptions)
      };
    }

    const refreshedLayouts = refreshLinkedOptionalBoxes(
      layouts,
      document,
      locked
    );

    if (!refreshedLayouts || areLayoutsIdentical(refreshedLayouts, currentLayouts)) {
      continue;
    }

    const candidate = createCandidateFromLayouts({
      document,
      layouts: refreshedLayouts,
      currentLayouts,
      generationStyle: baseCandidate.generationStyle,
      archetype: baseCandidate.archetype,
      density: modes.density,
      headlineSize: modes.headlineSize,
      bodyBoxMode: modes.bodyBoxMode,
      imageMode: modes.imageMode,
      intensity: modes.intensity,
      recentLayouts
    });

    if (candidate) {
      return candidate;
    }
  }

  for (const elementId of ALL_ELEMENT_IDS) {
    if (locked.has(elementId) || !isVisibleBox(baseCandidate.layouts[elementId])) {
      continue;
    }

    for (const deltaY of [72, -72, 144, -144, 216, -216]) {
      const currentBox = baseCandidate.layouts[elementId];
      const y = clamp(
        currentBox.y + deltaY,
        document.grid.margin,
        document.size.height - document.grid.margin - currentBox.height
      );
      const layouts: LayoutsByElement = {
        headline: { ...baseCandidate.layouts.headline },
        subheadline: { ...baseCandidate.layouts.subheadline },
        body: { ...baseCandidate.layouts.body },
        caption: { ...baseCandidate.layouts.caption },
        image: { ...baseCandidate.layouts.image },
        logo: { ...baseCandidate.layouts.logo },
        [elementId]: {
          ...currentBox,
          y
        }
      };
      const refreshedLayouts = refreshLinkedOptionalBoxes(
        layouts,
        document,
        locked
      );

      if (
        !refreshedLayouts ||
        areLayoutsIdentical(refreshedLayouts, currentLayouts)
      ) {
        continue;
      }

      const candidate = createCandidateFromLayouts({
        document,
        layouts: refreshedLayouts,
        currentLayouts,
        generationStyle: baseCandidate.generationStyle,
        archetype: baseCandidate.archetype,
        density: baseCandidate.density,
        headlineSize: baseCandidate.headlineSize,
        bodyBoxMode: baseCandidate.bodyBoxMode,
        imageMode: baseCandidate.imageMode,
        intensity: baseCandidate.intensity,
        recentLayouts
      });

      if (candidate) {
        return candidate;
      }
    }
  }

  return null;
};

const createCurrentLayoutCandidate = (
  currentLayouts: LayoutsByElement,
  document: MvpDocument,
  archetype: Archetype,
  generationStyle: GenerationStyle
): Candidate => {
  const modes = fallbackModesForArchetype(archetype, generationStyle);
  const signature = createSignature(
    currentLayouts,
    document,
    archetype,
    modes.headlineSize,
    modes.bodyBoxMode,
    modes.imageMode,
    modes.intensity
  );
  const signatureHash = createSignatureHash(currentLayouts, signature, document);

  return {
    generationStyle,
    archetype,
    ...modes,
    signature,
    signatureHash,
    visualDistance: 0,
    similarityPenalty: Number.POSITIVE_INFINITY,
    layouts: currentLayouts,
    score: Number.NEGATIVE_INFINITY,
    ...getLayoutMetrics(currentLayouts, document)
  };
};

const differsFromCurrent = (
  candidate: Candidate,
  currentLayouts: LayoutsByElement
) =>
  (Object.keys(candidate.layouts) as LayoutElementId[]).some((id) => {
    const next = candidate.layouts[id];
    const current = currentLayouts[id];

    return (
      next.x !== current.x ||
      next.y !== current.y ||
      next.width !== current.width ||
      next.height !== current.height ||
      next.startColumn !== current.startColumn ||
      next.spanColumns !== current.spanColumns ||
      (next.rotation ?? 0) !== (current.rotation ?? 0) ||
      (next.orientation ?? "horizontal") !==
        (current.orientation ?? "horizontal") ||
      (next.visualMode ?? "normal") !== (current.visualMode ?? "normal") ||
      (next.zIndex ?? 0) !== (current.zIndex ?? 0) ||
      (next.textColumns ?? 1) !== (current.textColumns ?? 1) ||
      (next.columnGap ?? 16) !== (current.columnGap ?? 16) ||
      (next.captionAnchor ?? "bottom") !==
        (current.captionAnchor ?? "bottom") ||
      (next.captionGap ?? 12) !== (current.captionGap ?? 12) ||
      (next.allowOverlapWith ?? []).join(",") !==
        (current.allowOverlapWith ?? []).join(",")
    );
  });

type GuaranteedBuildResult = {
  candidate: Candidate | null;
  builderUsed: string;
  repairUsed: boolean;
  universalSafeLayoutUsed: boolean;
  forcedMutationUsed: boolean;
  mutationSucceeded: boolean;
  layoutValidBeforeRepair: boolean;
  layoutValidAfterRepair: boolean;
  skipReason: string | null;
  reasonIfFailed: string | null;
};

const cloneLayouts = (layouts: LayoutsByElement): LayoutsByElement => ({
  headline: { ...layouts.headline },
  subheadline: { ...layouts.subheadline },
  body: { ...layouts.body },
  caption: { ...layouts.caption },
  image: { ...layouts.image },
  logo: { ...layouts.logo }
});

const safeLogo = (document: MvpDocument, hasLogo: boolean) =>
  hasLogo ? layoutBox(document, 1, 2, document.grid.margin, 46) : emptyBox();

const subheadlineBelow = (
  document: MvpDocument,
  headline: LayoutBox,
  hasSubheadline: boolean
) => {
  if (!hasSubheadline) {
    return emptyBox();
  }

  const spanColumns = clamp(headline.spanColumns, 4, 8);
  const startColumn = clamp(headline.startColumn, 1, 13 - spanColumns);

  return layoutBox(
    document,
    startColumn,
    spanColumns,
    headline.y + headline.height + 12,
    64
  );
};

const captionNearImage = (
  document: MvpDocument,
  image: LayoutBox,
  hasCaption: boolean
) => {
  return positionCaptionNearImage(document, image, hasCaption);
};

const normalizeBodyBox = (document: MvpDocument, box: LayoutBox): LayoutBox => ({
  ...box,
  zIndex: box.zIndex ?? 2,
  textColumns:
    box.textColumns ??
    (box.spanColumns >= 10 ? 3 : box.spanColumns >= 8 ? 2 : 1),
  columnGap: box.columnGap ?? document.grid.gutter
});

const assembleScheduledLayouts = ({
  document,
  headline,
  body,
  image,
  hasSubheadline,
  hasCaption,
  hasLogo,
  subheadline,
  caption,
  logo
}: {
  document: MvpDocument;
  headline: LayoutBox;
  body: LayoutBox;
  image: LayoutBox;
  hasSubheadline: boolean;
  hasCaption: boolean;
  hasLogo: boolean;
  subheadline?: LayoutBox;
  caption?: LayoutBox;
  logo?: LayoutBox;
}): LayoutsByElement => ({
  headline: { ...headline, zIndex: headline.zIndex ?? 2 },
  subheadline:
    subheadline
      ? { ...subheadline, zIndex: subheadline.zIndex ?? 2 }
      : subheadlineBelow(document, headline, hasSubheadline),
  body: normalizeBodyBox(document, body),
  caption:
    caption
      ? { ...caption, zIndex: caption.zIndex ?? 3 }
      : captionNearImage(document, image, hasCaption),
  image: { ...image, zIndex: image.zIndex ?? 1 },
  logo: {
    ...(logo ?? safeLogo(document, hasLogo)),
    zIndex: (logo ?? safeLogo(document, hasLogo)).zIndex ?? 3
  }
});

type PosterBuilder = (
  document: MvpDocument,
  hasSubheadline: boolean,
  hasCaption: boolean,
  hasLogo: boolean
) => LayoutsByElement;

const buildPosterFullWidthHeadline: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const headline = withBoxStyle(layoutBox(document, 1, 12, 82, 220), {
    visualMode: "poster-band",
    zIndex: 2
  });
  const image = layoutBox(document, 8, 5, 450, 230);

  return assembleScheduledLayouts({
    document,
    headline,
    image,
    body: layoutBox(document, 1, 4, 780, 115),
    caption: positionCaptionNearImage(document, image, hasCaption),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterFullHeightHeadline = (
  document: MvpDocument,
  hasSubheadline: boolean,
  hasCaption: boolean,
  hasLogo: boolean,
  side: "left" | "right"
) => {
  const bottom = document.size.height - document.grid.margin;
  const isLeft = side === "left";
  const headline = withBoxStyle(
    layoutBox(document, isLeft ? 1 : 10, 3, document.grid.margin, 1010),
    {
      rotation: isLeft ? -90 : 90,
      orientation: isLeft ? "vertical-left" : "vertical-right",
      visualMode: "poster-spine",
      zIndex: 3
    }
  );
  const image = withBoxStyle(
    layoutBox(document, isLeft ? 5 : 1, 7, 172, 430),
    { zIndex: 1 }
  );

  return assembleScheduledLayouts({
    document,
    headline,
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, isLeft ? 5 : 4, 5, 76, 52), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: withBoxStyle(layoutBox(document, isLeft ? 5 : 1, 7, 720, 132), {
      textColumns: 2,
      columnGap: 28,
      zIndex: 2
    }),
    caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
    logo: hasLogo
      ? layoutBox(document, isLeft ? 11 : 1, 2, bottom - 46, 46)
      : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterFullHeightHeadlineLeft: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) =>
  buildPosterFullHeightHeadline(
    document,
    hasSubheadline,
    hasCaption,
    hasLogo,
    "left"
  );

const buildPosterFullHeightHeadlineRight: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) =>
  buildPosterFullHeightHeadline(
    document,
    hasSubheadline,
    hasCaption,
    hasLogo,
    "right"
  );

const buildPosterHeadlineOverImage: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = withBoxStyle(layoutBox(document, 2, 10, 275, 470), {
    allowOverlapWith: ["headline"],
    zIndex: 1
  });

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 12, 145, 220), {
      allowOverlapWith: ["image"],
      visualMode: "poster-crop",
      zIndex: 3
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 1, 6, 82, 58), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: withBoxStyle(layoutBox(document, 1, 8, 850, 112), {
      textColumns: 2,
      columnGap: document.grid.gutter,
      zIndex: 2
    }),
    caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterImageOverType: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = withBoxStyle(layoutBox(document, 6, 6, 510, 220), {
    allowOverlapWith: ["headline"],
    zIndex: 2
  });

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 11, 220, 360), {
      allowOverlapWith: ["image"],
      visualMode: "poster-crop",
      zIndex: 1
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 1, 5, 112, 64), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: withBoxStyle(layoutBox(document, 1, 8, 830, 120), {
      textColumns: 2,
      columnGap: document.grid.gutter,
      zIndex: 2
    }),
    caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterTypeImageCollision: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = withBoxStyle(layoutBox(document, 2, 7, 340, 330), {
    allowOverlapWith: ["headline"],
    zIndex: 1
  });

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 2, 72, 930), {
      allowOverlapWith: ["image"],
      rotation: -90,
      orientation: "vertical-left",
      visualMode: "poster-spine",
      zIndex: 2
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 4, 6, 96, 52), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: layoutBox(document, 8, 5, 760, 122),
    caption: positionCaptionNearImage(document, image, hasCaption, "right"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterEdgeCaption: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = layoutBox(document, 3, 8, 240, 440);

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 12, 72, 130), {
      visualMode: "poster-band"
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 1, 5, 930, 64), {
          visualMode: "poster-label"
        })
      : emptyBox(),
    image,
    body: layoutBox(document, 1, 4, 775, 110),
    caption: positionCaptionNearImage(document, image, hasCaption, "right"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterHugeTypeCrop: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = layoutBox(document, 10, 3, 760, 145);

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 12, 110, 510), {
      visualMode: "poster-crop"
    }),
    image,
    body: layoutBox(document, 1, 4, 760, 105),
    caption: positionCaptionNearImage(document, image, hasCaption),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterVerticalSpineLeft: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = layoutBox(document, 4, 9, 190, 430);

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 2, 72, 900), {
      rotation: -90,
      orientation: "vertical-left",
      visualMode: "poster-spine"
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 4, 5, 76, 52), {
          visualMode: "poster-label"
        })
      : emptyBox(),
    image,
    body: layoutBox(document, 4, 5, 720, 125),
    caption: positionCaptionNearImage(document, image, hasCaption),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterVerticalSpineRight: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = layoutBox(document, 1, 8, 150, 430);

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 11, 2, 72, 900), {
      rotation: 90,
      orientation: "vertical-right",
      visualMode: "poster-spine"
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 5, 5, 70, 52), {
          visualMode: "poster-label"
        })
      : emptyBox(),
    image,
    body: layoutBox(document, 1, 5, 675, 125),
    caption: positionCaptionNearImage(document, image, hasCaption, "right"),
    logo: hasLogo ? layoutBox(document, 1, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterWideBodyBand: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = withBoxStyle(layoutBox(document, 8, 5, 320, 260), {
    zIndex: 1
  });

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 12, 72, 160), {
      visualMode: "poster-band",
      zIndex: 2
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 1, 6, 248, 60), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: withBoxStyle(layoutBox(document, 1, 12, 835, 158), {
      textColumns: 3,
      columnGap: 32,
      zIndex: 2
    }),
    caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const buildPosterTypeSpecimen: PosterBuilder = (
  document,
  hasSubheadline,
  hasCaption,
  hasLogo
) => {
  const bottom = document.size.height - document.grid.margin;
  const image = withBoxStyle(layoutBox(document, 10, 3, 690, 140), {
    zIndex: 1
  });

  return assembleScheduledLayouts({
    document,
    headline: withBoxStyle(layoutBox(document, 1, 12, 112, 470), {
      visualMode: "poster-crop",
      zIndex: 2
    }),
    subheadline: hasSubheadline
      ? withBoxStyle(layoutBox(document, 1, 7, 600, 64), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox(),
    image,
    body: layoutBox(document, 1, 5, 770, 126),
    caption: positionCaptionNearImage(document, image, hasCaption, "left"),
    logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const POSTER_BUILDERS: Partial<Record<Archetype, PosterBuilder>> = {
  "poster-full-width-headline": buildPosterFullWidthHeadline,
  "poster-full-height-headline-left": buildPosterFullHeightHeadlineLeft,
  "poster-full-height-headline-right": buildPosterFullHeightHeadlineRight,
  "poster-headline-over-image": buildPosterHeadlineOverImage,
  "poster-image-over-type": buildPosterImageOverType,
  "poster-type-image-collision": buildPosterTypeImageCollision,
  "poster-edge-caption": buildPosterEdgeCaption,
  "poster-huge-type-crop": buildPosterHugeTypeCrop,
  "poster-vertical-spine-left": buildPosterVerticalSpineLeft,
  "poster-vertical-spine-right": buildPosterVerticalSpineRight,
  "poster-wide-body-band": buildPosterWideBodyBand,
  "poster-type-specimen": buildPosterTypeSpecimen
};

const createScheduledSafeLayouts = (
  document: MvpDocument,
  archetype: Archetype,
  hasSubheadline: boolean,
  hasCaption: boolean,
  hasLogo: boolean
): LayoutsByElement => {
  const bottom = document.size.height - document.grid.margin;
  const posterBuilder = POSTER_BUILDERS[archetype];

  if (posterBuilder) {
    return posterBuilder(document, hasSubheadline, hasCaption, hasLogo);
  }

  if (archetype === "poster-full-width-headline") {
    const headline = withBoxStyle(layoutBox(document, 1, 12, 82, 220), {
      visualMode: "poster-band",
      zIndex: 2
    });
    const image = layoutBox(document, 8, 5, 450, 230);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 4, 780, 115),
      caption: captionNearImage(document, image, hasCaption),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (
    archetype === "poster-full-height-headline-left" ||
    archetype === "poster-full-height-headline-right"
  ) {
    const isLeft = archetype === "poster-full-height-headline-left";
    const headline = withBoxStyle(
      layoutBox(document, isLeft ? 1 : 10, 3, document.grid.margin, 1010),
      {
        rotation: isLeft ? -90 : 90,
        orientation: isLeft ? "vertical-left" : "vertical-right",
        visualMode: "poster-spine",
        zIndex: 3
      }
    );
    const image = withBoxStyle(
      layoutBox(document, isLeft ? 5 : 1, 7, 172, 430),
      { zIndex: 1 }
    );
    const subheadline = hasSubheadline
      ? withBoxStyle(layoutBox(document, isLeft ? 5 : 4, 5, 76, 52), {
          visualMode: "poster-label",
          zIndex: 2
        })
      : emptyBox();

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline,
      image,
      body: withBoxStyle(layoutBox(document, isLeft ? 5 : 1, 7, 720, 132), {
        textColumns: 2,
        columnGap: 28,
        zIndex: 2
      }),
      caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
      logo: hasLogo
        ? layoutBox(document, isLeft ? 11 : 1, 2, bottom - 46, 46)
        : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-headline-over-image") {
    const image = withBoxStyle(layoutBox(document, 2, 10, 275, 470), {
      allowOverlapWith: ["headline"],
      zIndex: 1
    });
    const headline = withBoxStyle(layoutBox(document, 1, 12, 145, 220), {
      allowOverlapWith: ["image"],
      visualMode: "poster-crop",
      zIndex: 3
    });

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 1, 6, 82, 58), {
            visualMode: "poster-label",
            zIndex: 2
          })
        : emptyBox(),
      image,
      body: withBoxStyle(layoutBox(document, 1, 8, 850, 112), {
        textColumns: 2,
        columnGap: document.grid.gutter,
        zIndex: 2
      }),
      caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-image-over-type") {
    const headline = withBoxStyle(layoutBox(document, 1, 11, 220, 360), {
      allowOverlapWith: ["image"],
      visualMode: "poster-crop",
      zIndex: 1
    });
    const image = withBoxStyle(layoutBox(document, 6, 6, 510, 220), {
      allowOverlapWith: ["headline"],
      zIndex: 2
    });

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 1, 5, 112, 64), {
            visualMode: "poster-label",
            zIndex: 2
          })
        : emptyBox(),
      image,
      body: withBoxStyle(layoutBox(document, 1, 8, 830, 120), {
        textColumns: 2,
        columnGap: document.grid.gutter,
        zIndex: 2
      }),
      caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-type-image-collision") {
    const headline = withBoxStyle(layoutBox(document, 1, 2, 72, 930), {
      allowOverlapWith: ["image"],
      rotation: -90,
      orientation: "vertical-left",
      visualMode: "poster-spine",
      zIndex: 2
    });
    const image = withBoxStyle(layoutBox(document, 2, 7, 340, 330), {
      allowOverlapWith: ["headline"],
      zIndex: 1
    });

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 4, 6, 96, 52), {
            visualMode: "poster-label",
            zIndex: 2
          })
        : emptyBox(),
      image,
      body: layoutBox(document, 8, 5, 760, 122),
      caption: positionCaptionNearImage(document, image, hasCaption, "right"),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-vertical-spine-left") {
    const headline = withBoxStyle(layoutBox(document, 1, 2, 72, 900), {
      rotation: -90,
      orientation: "vertical-left",
      visualMode: "poster-spine"
    });
    const image = layoutBox(document, 4, 9, 190, 430);
    const subheadline = hasSubheadline
      ? withBoxStyle(layoutBox(document, 4, 5, 76, 52), {
          visualMode: "poster-label"
        })
      : emptyBox();

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline,
      image,
      body: layoutBox(document, 4, 5, 720, 125),
      caption: captionNearImage(document, image, hasCaption),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-vertical-spine-right") {
    const headline = withBoxStyle(layoutBox(document, 11, 2, 72, 900), {
      rotation: 90,
      orientation: "vertical-right",
      visualMode: "poster-spine"
    });
    const image = layoutBox(document, 1, 8, 150, 430);
    const caption = hasCaption
      ? withBoxStyle(layoutBox(document, 9, 1, 150, 430), {
          rotation: 90,
          orientation: "vertical-right",
          visualMode: "poster-label",
          captionAnchor: "right",
          captionGap: document.grid.gutter
        })
      : emptyBox();
    const subheadline = hasSubheadline
      ? withBoxStyle(layoutBox(document, 5, 5, 70, 52), {
          visualMode: "poster-label"
        })
      : emptyBox();

    return assembleScheduledLayouts({
      document,
      headline,
      subheadline,
      image,
      body: layoutBox(document, 1, 5, 675, 125),
      caption,
      logo: hasLogo ? layoutBox(document, 1, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-wide-body-band") {
    const image = withBoxStyle(layoutBox(document, 8, 5, 320, 260), {
      zIndex: 1
    });

    return assembleScheduledLayouts({
      document,
      headline: withBoxStyle(layoutBox(document, 1, 12, 72, 160), {
        visualMode: "poster-band",
        zIndex: 2
      }),
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 1, 6, 248, 60), {
            visualMode: "poster-label",
            zIndex: 2
          })
        : emptyBox(),
      image,
      body: withBoxStyle(layoutBox(document, 1, 12, 835, 158), {
        textColumns: 3,
        columnGap: 32,
        zIndex: 2
      }),
      caption: positionCaptionNearImage(document, image, hasCaption, "bottom"),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-type-specimen") {
    const image = withBoxStyle(layoutBox(document, 10, 3, 690, 140), {
      zIndex: 1
    });

    return assembleScheduledLayouts({
      document,
      headline: withBoxStyle(layoutBox(document, 1, 12, 112, 470), {
        visualMode: "poster-crop",
        zIndex: 2
      }),
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 1, 7, 600, 64), {
            visualMode: "poster-label",
            zIndex: 2
          })
        : emptyBox(),
      image,
      body: layoutBox(document, 1, 5, 770, 126),
      caption: positionCaptionNearImage(document, image, hasCaption, "left"),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-huge-type-crop") {
    const headline = withBoxStyle(layoutBox(document, 1, 12, 110, 510), {
      visualMode: "poster-crop"
    });
    const image = layoutBox(document, 10, 3, 760, 145);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 4, 760, 105),
      caption: captionNearImage(document, image, hasCaption),
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-edge-caption") {
    const image = layoutBox(document, 3, 8, 240, 440);
    const caption = hasCaption
      ? withBoxStyle(layoutBox(document, 11, 1, 240, 440), {
          rotation: 90,
          orientation: "vertical-right",
          visualMode: "poster-label",
          captionAnchor: "right",
          captionGap: document.grid.gutter
        })
      : emptyBox();

    return assembleScheduledLayouts({
      document,
      headline: withBoxStyle(layoutBox(document, 1, 12, 72, 130), {
        visualMode: "poster-band"
      }),
      subheadline: hasSubheadline
        ? withBoxStyle(layoutBox(document, 1, 5, 930, 64), {
            visualMode: "poster-label"
          })
        : emptyBox(),
      image,
      body: layoutBox(document, 1, 4, 775, 110),
      caption,
      logo: hasLogo ? layoutBox(document, 11, 2, bottom - 46, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-type-image-contrast") {
    if (random() > 0.5) {
      const headline = withBoxStyle(layoutBox(document, 1, 2, 72, 860), {
        rotation: -90,
        orientation: "vertical-left",
        visualMode: "poster-spine"
      });
      const image = layoutBox(document, 4, 9, 125, 560);

      return assembleScheduledLayouts({
        document,
        headline,
        subheadline: hasSubheadline
          ? withBoxStyle(layoutBox(document, 4, 5, 760, 64), {
              visualMode: "poster-label"
            })
          : emptyBox(),
        image,
        body: layoutBox(document, 4, 4, 850, 96),
        caption: captionNearImage(document, image, hasCaption),
        hasSubheadline,
        hasCaption,
        hasLogo
      });
    }

    const image = layoutBox(document, 10, 3, 610, 145);

    return assembleScheduledLayouts({
      document,
      headline: withBoxStyle(layoutBox(document, 1, 12, 90, 390), {
        visualMode: "poster-crop"
      }),
      image,
      body: layoutBox(document, 1, 4, 710, 110),
      caption: hasCaption
        ? withBoxStyle(layoutBox(document, 9, 1, 610, 145), {
            rotation: -90,
            orientation: "vertical-left",
            visualMode: "poster-label"
          })
        : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "poster-huge-headline") {
    const headline = withBoxStyle(layoutBox(document, 1, 12, 96, 360), {
      visualMode: "poster-band"
    });
    const image = layoutBox(document, 9, 4, 590, 170);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 5, 810, 150),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "image-dominant") {
    const image = layoutBox(document, 1, 12, 72, 610);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 2, 8, 770, 110),
      image,
      body: layoutBox(document, 2, 5, 990, 80),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "text-dominant") {
    const headline = layoutBox(document, 1, 12, 86, 370);
    const image = layoutBox(document, 10, 3, 560, 135);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 7, 585, 290),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "split-vertical") {
    const image = layoutBox(document, 7, 6, 80, 680);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 5, 96, 150),
      image,
      body: layoutBox(document, 1, 5, 330, 390),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "split-horizontal") {
    const image = layoutBox(document, 1, 12, bottom - 360, 320);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 9, 80, 140),
      image,
      body: layoutBox(document, 1, 8, 300, 150),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "minimal-big-whitespace") {
    const headline = layoutBox(document, 7, 6, 120, 150);
    const image = layoutBox(document, 2, 4, 470, 150);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 7, 4, 350, 120),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "catalog-card") {
    const image = layoutBox(document, 4, 6, 330, 340);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 8, 88, 120),
      image,
      body: layoutBox(document, 1, 4, 815, 120),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "editorial-balance" || archetype === "quiet-editorial") {
    const headline = layoutBox(document, 1, 6, 110, 150);
    const image = layoutBox(document, 8, 5, 185, 385);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 6, 390, 280),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "corner-composition") {
    const headline = layoutBox(document, 7, 6, 96, 140);
    const image = layoutBox(document, 7, 4, 530, 165);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 7, 4, 320, 125),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "diagonal-rhythm") {
    const headline = layoutBox(document, 1, 7, 80, 150);
    const image = layoutBox(document, 4, 6, 340, 270);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 8, 4, 725, 150),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "hero-image-top") {
    const image = layoutBox(document, 1, 12, 64, 330);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 10, 500, 140),
      image,
      body: layoutBox(document, 1, 6, 790, 190),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "hero-image-bottom") {
    const image = layoutBox(document, 1, 12, bottom - 350, 330);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 10, 90, 150),
      image,
      body: layoutBox(document, 1, 6, 350, 185),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "small-image-accent") {
    const headline = layoutBox(document, 1, 10, 105, 260);
    const image = layoutBox(document, 10, 3, 530, 135);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 7, 565, 260),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "tall-body-column") {
    const headline = layoutBox(document, 1, 5, 80, 150);
    const image = layoutBox(document, 8, 5, 250, 360);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 5, 345, 540),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "wide-body-band") {
    const image = layoutBox(document, 8, 5, 330, 250);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 9, 80, 140),
      image,
      body: layoutBox(document, 1, 12, 900, 110),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "type-specimen") {
    const headline = layoutBox(document, 1, 12, 130, 430);
    const image = layoutBox(document, 10, 3, 680, 130);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 1, 5, 760, 145),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "magazine") {
    const image = layoutBox(document, 1, 12, 98, 500);

    return assembleScheduledLayouts({
      document,
      headline: layoutBox(document, 1, 8, 700, 120),
      image,
      body: layoutBox(document, 1, 6, 890, 150),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "asymmetric") {
    const headline = layoutBox(document, 1, 6, 105, 170);
    const image = layoutBox(document, 6, 7, 405, 330);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 8, 5, 130, 180),
      caption: captionNearImage(document, image, hasCaption),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  if (archetype === "logo-led") {
    const headline = layoutBox(document, 3, 7, 126, 140);
    const image = layoutBox(document, 8, 5, 365, 310);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, 3, 4, 355, 260),
      caption: captionNearImage(document, image, hasCaption),
      logo: hasLogo ? layoutBox(document, 1, 2, 80, 46) : emptyBox(),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  return assembleScheduledLayouts({
    document,
    headline: layoutBox(document, 1, 6, 110, 150),
    image: layoutBox(document, 8, 5, 185, 385),
    body: layoutBox(document, 1, 5, 390, 250),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const createUniversalSafeLayouts = ({
  document,
  currentLayouts,
  locked,
  hasSubheadline,
  hasCaption,
  hasLogo
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  locked: Set<LayoutElementId>;
  hasSubheadline: boolean;
  hasCaption: boolean;
  hasLogo: boolean;
}): LayoutsByElement => {
  if (locked.has("image") && isVisibleBox(currentLayouts.image)) {
    const image = currentLayouts.image;
    const textStart = image.startColumn >= 7 ? 1 : 8;
    const textSpan = 5;
    const headline = layoutBox(document, textStart, textSpan, 92, 145);

    return assembleScheduledLayouts({
      document,
      headline,
      image,
      body: layoutBox(document, textStart, textSpan, 340, 280),
      caption: locked.has("caption")
        ? currentLayouts.caption
        : captionNearImage(document, image, hasCaption),
      logo: locked.has("logo") ? currentLayouts.logo : safeLogo(document, hasLogo),
      hasSubheadline,
      hasCaption,
      hasLogo
    });
  }

  const headline = layoutBox(document, 1, 6, 110, 150);
  const image = layoutBox(document, 8, 5, 190, 380);

  return assembleScheduledLayouts({
    document,
    headline,
    image,
    body: layoutBox(document, 1, 5, 390, 260),
    caption: captionNearImage(document, image, hasCaption),
    logo: safeLogo(document, hasLogo),
    hasSubheadline,
    hasCaption,
    hasLogo
  });
};

const clampBoxToPage = (
  document: MvpDocument,
  box: LayoutBox
): LayoutBox => {
  if (!isVisibleBox(box)) {
    return box;
  }

  const spanColumns = clamp(box.spanColumns, 1, 12);
  const startColumn = clamp(box.startColumn, 1, 13 - spanColumns);
  const maxHeight = document.size.height - document.grid.margin * 2;
  const height = clamp(box.height, 40, maxHeight);

  return {
    ...layoutBox(
      document,
      startColumn,
      spanColumns,
      clamp(
        box.y,
        document.grid.margin,
        document.size.height - document.grid.margin - height
      ),
      height
    ),
    rotation: box.rotation ?? 0,
    orientation: box.orientation ?? "horizontal",
    visualMode: box.visualMode ?? "normal",
    allowOverlapWith: box.allowOverlapWith,
    zIndex: box.zIndex,
    textColumns: box.textColumns,
    columnGap: box.columnGap,
    captionAnchor: box.captionAnchor,
    captionGap: box.captionGap
  };
};

const reanchorCaptionToImage = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  locked: Set<LayoutElementId>
): LayoutsByElement => {
  if (!isVisibleBox(layouts.caption) || locked.has("caption")) {
    return layouts;
  }

  return {
    ...layouts,
    caption: positionCaptionNearImage(
      document,
      layouts.image,
      true,
      layouts.caption.captionAnchor ?? "bottom",
      [
        layouts.headline,
        layouts.subheadline,
        layouts.body,
        layouts.image,
        layouts.logo
      ]
    )
  };
};

const isPosterLikeLayout = (layouts: LayoutsByElement) =>
  (layouts.headline.visualMode ?? "normal").startsWith("poster") ||
  (layouts.subheadline.visualMode ?? "normal").startsWith("poster") ||
  (layouts.caption.visualMode ?? "normal").startsWith("caption");

const alignLogoToComposition = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  locked: Set<LayoutElementId>
): LayoutBox => {
  if (!isVisibleBox(layouts.logo) || locked.has("logo")) {
    return layouts.logo;
  }

  const logoBase = layoutBox(document, 1, 2, document.grid.margin, 46);
  const targets = [
    layouts.headline,
    layouts.image,
    layouts.body,
    layouts.caption,
    layouts.subheadline
  ].filter(isVisibleBox);
  const options = targets.flatMap((target) => {
    const logoGap = MIN_VERTICAL_GAP + 4;
    const left = target.x;
    const right = target.x + target.width - logoBase.width;
    const above = target.y - logoBase.height - logoGap;
    const below = target.y + target.height + logoGap;

    return [
      withManualGeometry(logoBase, { x: left, y: above }),
      withManualGeometry(logoBase, { x: right, y: above }),
      withManualGeometry(logoBase, { x: left, y: below }),
      withManualGeometry(logoBase, { x: right, y: below })
    ];
  }).filter((box) => isBoxInsidePage(box, document.size));
  const existingBoxes = [
    layouts.headline,
    layouts.subheadline,
    layouts.body,
    layouts.caption,
    layouts.image
  ].filter(isVisibleBox);

  return firstValidBox(document, existingBoxes, options) ?? layouts.logo;
};

const attachPosterGroups = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  locked: Set<LayoutElementId>
): LayoutsByElement => {
  if (!isPosterLikeLayout(layouts)) {
    return reanchorCaptionToImage(layouts, document, locked);
  }

  let nextLayouts = cloneLayouts(layouts);

  if (isVisibleBox(nextLayouts.subheadline) && !locked.has("subheadline")) {
    nextLayouts = {
      ...nextLayouts,
      subheadline: positionSubheadlineNearHeadline(
        document,
        nextLayouts.headline,
        true,
        [
          nextLayouts.image,
          nextLayouts.body,
          nextLayouts.caption,
          nextLayouts.logo
        ].filter(isVisibleBox)
      )
    };
  }

  nextLayouts = reanchorCaptionToImage(nextLayouts, document, locked);

  if (isVisibleBox(nextLayouts.logo) && !locked.has("logo")) {
    nextLayouts = {
      ...nextLayouts,
      logo: {
        ...alignLogoToComposition(nextLayouts, document, locked),
        zIndex: nextLayouts.logo.zIndex ?? 3
      }
    };
  }

  return nextLayouts;
};

const repairLayout = (
  layouts: LayoutsByElement,
  document: MvpDocument,
  locked: Set<LayoutElementId>
): LayoutsByElement | null => {
  let nextLayouts = cloneLayouts(layouts);

  for (const elementId of ALL_ELEMENT_IDS) {
    if (!locked.has(elementId)) {
      nextLayouts[elementId] = clampBoxToPage(document, nextLayouts[elementId]);
    }
  }

  nextLayouts = attachPosterGroups(nextLayouts, document, locked);

  for (let pass = 0; pass < 14; pass += 1) {
    if (isGeneratedLayoutValid(nextLayouts, document)) {
      return nextLayouts;
    }

    let changed = false;

    for (let firstIndex = 0; firstIndex < ALL_ELEMENT_IDS.length; firstIndex += 1) {
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < ALL_ELEMENT_IDS.length;
        secondIndex += 1
      ) {
        const firstId = ALL_ELEMENT_IDS[firstIndex];
        const secondId = ALL_ELEMENT_IDS[secondIndex];
        const firstBox = nextLayouts[firstId];
        const secondBox = nextLayouts[secondId];

        if (!isVisibleBox(firstBox) || !isVisibleBox(secondBox)) {
          continue;
        }

        const isHeadlineGroup =
          (firstId === "headline" && secondId === "subheadline") ||
          (firstId === "subheadline" && secondId === "headline");
        const isImageGroup =
          (firstId === "image" && secondId === "caption") ||
          (firstId === "caption" && secondId === "image");
        const gap = isHeadlineGroup || isImageGroup ? 0 : MIN_VERTICAL_GAP;

        if (!doBoxesOverlap(firstBox, secondBox, gap)) {
          continue;
        }

        if (
          allowsIntentionalOverlap(firstId, firstBox, secondId, secondBox)
        ) {
          continue;
        }

        const targetId = !locked.has(secondId)
          ? secondId
          : !locked.has(firstId)
            ? firstId
            : null;

        if (!targetId) {
          continue;
        }

        const blocker = targetId === secondId ? firstBox : secondBox;
        const target = nextLayouts[targetId];
        const movedY = blocker.y + blocker.height + gap;
        const maxY = document.size.height - document.grid.margin - target.height;

        nextLayouts[targetId] = {
          ...target,
          y:
            movedY <= maxY
              ? movedY
              : document.grid.margin + pass * 24
        };
        nextLayouts[targetId] = clampBoxToPage(document, nextLayouts[targetId]);
        nextLayouts = attachPosterGroups(nextLayouts, document, locked);
        changed = true;
      }
    }

    if (!changed) {
      break;
    }
  }

  return isGeneratedLayoutValid(nextLayouts, document) ? nextLayouts : null;
};

const forceSimpleMutation = ({
  document,
  currentLayouts,
  baseCandidate,
  locked,
  headlineText,
  bodyText,
  recentLayouts
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  baseCandidate: Candidate;
  locked: Set<LayoutElementId>;
  headlineText: string;
  bodyText: string;
  recentLayouts: LayoutMemoryItem[];
}): Candidate | null => {
  const mutatedCandidate = forceMutateUnlockedElements({
    document,
    currentLayouts,
    baseCandidate,
    locked,
    headlineText,
    bodyText,
    recentLayouts
  });

  if (mutatedCandidate) {
    return mutatedCandidate;
  }

  for (const elementId of ["headline", "body", "image"] as LayoutElementId[]) {
    if (locked.has(elementId)) {
      continue;
    }

    for (const deltaY of [48, 96, -48, 144, -96]) {
      const layouts = cloneLayouts(baseCandidate.layouts);
      const box = layouts[elementId];
      const y = clamp(
        box.y + deltaY,
        document.grid.margin,
        document.size.height - document.grid.margin - box.height
      );

      layouts[elementId] = { ...box, y };

      const refreshedLayouts =
        refreshLinkedOptionalBoxes(layouts, document, locked) ?? layouts;
      const repairedLayouts = repairLayout(refreshedLayouts, document, locked);

      if (!repairedLayouts || areLayoutsIdentical(repairedLayouts, currentLayouts)) {
        continue;
      }

      const candidate = createCandidateFromLayouts({
        document,
        layouts: repairedLayouts,
        currentLayouts,
        generationStyle: baseCandidate.generationStyle,
        archetype: baseCandidate.archetype,
        density: baseCandidate.density,
        headlineSize: baseCandidate.headlineSize,
        bodyBoxMode: baseCandidate.bodyBoxMode,
        imageMode: baseCandidate.imageMode,
        intensity: baseCandidate.intensity,
        recentLayouts
      });

      if (candidate) {
        return candidate;
      }
    }
  }

  return null;
};

const buildGuaranteedCandidate = ({
  document,
  currentLayouts,
  locked,
  generationStyle,
  archetype,
  headlineText,
  bodyText,
  subheadlineText,
  captionText,
  hasLogo,
  recentLayouts
}: {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  locked: Set<LayoutElementId>;
  generationStyle: GenerationStyle;
  archetype: Archetype;
  headlineText: string;
  bodyText: string;
  subheadlineText: string;
  captionText: string;
  hasLogo: boolean;
  recentLayouts: LayoutMemoryItem[];
}): GuaranteedBuildResult => {
  const hasSubheadline = subheadlineText.trim().length > 0;
  const hasCaption = captionText.trim().length > 0;
  const modes = fallbackModesForArchetype(archetype, generationStyle);
  const strictPosterBuilder =
    generationStyle === "poster" && isPosterTypographyArchetype(archetype);
  const scheduledLayouts = attachPosterGroups(
    withLocks(
      createScheduledSafeLayouts(
        document,
        archetype,
        hasSubheadline,
        hasCaption,
        hasLogo
      ),
      currentLayouts,
      locked
    ),
    document,
    locked
  );
  const layoutValidBeforeRepair = isGeneratedLayoutValid(
    scheduledLayouts,
    document
  );
  let builderUsed = `scheduled-${archetype}`;
  let repairUsed = false;
  let universalSafeLayoutUsed = false;
  let layouts = layoutValidBeforeRepair
    ? scheduledLayouts
    : repairLayout(scheduledLayouts, document, locked);

  if (!layoutValidBeforeRepair) {
    repairUsed = Boolean(layouts);
  }

  if (!layouts && strictPosterBuilder) {
    builderUsed = `poster-simplified-${archetype}`;
    const simplifiedLayouts = attachPosterGroups(
      withLocks(
        createScheduledSafeLayouts(
          document,
          archetype,
          false,
          hasCaption,
          false
        ),
        currentLayouts,
        locked
      ),
      document,
      locked
    );

    layouts = isGeneratedLayoutValid(simplifiedLayouts, document)
      ? simplifiedLayouts
      : repairLayout(simplifiedLayouts, document, locked);
    repairUsed = repairUsed || Boolean(layouts);
  }

  if (!layouts && !strictPosterBuilder) {
    universalSafeLayoutUsed = true;
    builderUsed = "universal-safe-layout";
    const universalLayouts = attachPosterGroups(
      withLocks(
        createUniversalSafeLayouts({
          document,
          currentLayouts,
          locked,
          hasSubheadline,
          hasCaption,
          hasLogo
        }),
        currentLayouts,
        locked
      ),
      document,
      locked
    );

    layouts =
      isGeneratedLayoutValid(universalLayouts, document)
        ? universalLayouts
        : repairLayout(universalLayouts, document, locked);
    repairUsed = repairUsed || Boolean(layouts);
  }

  const posterValidationIssues =
    layouts && strictPosterBuilder
      ? validatePosterLayout(layouts, archetype, document)
      : [];
  const layoutValidAfterRepair = Boolean(
    layouts &&
      isGeneratedLayoutValid(layouts, document) &&
      posterValidationIssues.length === 0
  );

  if (!layouts || !layoutValidAfterRepair) {
    return {
      candidate: null,
      builderUsed,
      repairUsed,
      universalSafeLayoutUsed,
      forcedMutationUsed: false,
      mutationSucceeded: false,
      layoutValidBeforeRepair,
      layoutValidAfterRepair,
      skipReason: allMeaningfulElementsLocked(currentLayouts, locked)
        ? "Randomize skipped: all visible elements are locked."
        : strictPosterBuilder
          ? `Randomize skipped: poster builder failed ${archetype}: ${posterValidationIssues.join(", ") || "invalid layout"}.`
          : "Randomize skipped: scheduled builder, repair, and universal fallback could not produce a valid layout.",
      reasonIfFailed: strictPosterBuilder
        ? `Poster builder failed ${archetype}: ${posterValidationIssues.join(", ") || "invalid layout"}.`
        : "Guaranteed generation exhausted all fallback layouts."
    };
  }

  let candidate = createCandidateFromLayouts({
    document,
    layouts,
    currentLayouts,
    generationStyle,
    archetype,
    density: modes.density,
    headlineSize: modes.headlineSize,
    bodyBoxMode: modes.bodyBoxMode,
    imageMode: modes.imageMode,
    intensity: modes.intensity,
    recentLayouts
  });
  let forcedMutationUsed = false;
  let mutationSucceeded = false;

  if (candidate && areLayoutsIdentical(candidate.layouts, currentLayouts)) {
    forcedMutationUsed = true;
    const mutatedCandidate = forceSimpleMutation({
      document,
      currentLayouts,
      baseCandidate: candidate,
      locked,
      headlineText,
      bodyText,
      recentLayouts
    });

    if (mutatedCandidate) {
      candidate = mutatedCandidate;
      mutationSucceeded = true;
      builderUsed = `${builderUsed}+force-simple-mutation`;
    }
  }

  return {
    candidate,
    builderUsed,
    repairUsed,
    universalSafeLayoutUsed,
    forcedMutationUsed,
    mutationSucceeded,
    layoutValidBeforeRepair,
    layoutValidAfterRepair,
    skipReason:
      candidate && !areLayoutsIdentical(candidate.layouts, currentLayouts)
        ? null
        : "Randomize skipped: forced mutation could not create a non-identical layout.",
    reasonIfFailed:
      candidate && !areLayoutsIdentical(candidate.layouts, currentLayouts)
        ? null
        : "Guaranteed builder produced only the current layout."
  };
};

export const generateLayout = ({
  document,
  currentLayouts,
  lockedElementIds = [],
  seed,
  headlineText = "",
  subheadlineText = "",
  bodyText = "",
  captionText = "",
  hasLogo = false,
  generationStyle = "editorial",
  recentLayouts = []
}: GenerateLayoutInput): GenerateLayoutResult => {
  random = createSeededRandom(seed);
  const locked = new Set(lockedElementIds);
  const candidates: Candidate[] = [];
  const selectedArchetype = selectArchetype(recentLayouts, generationStyle);
  const scheduleIndex = scheduleIndexForStyle(recentLayouts, generationStyle);
  let candidatesGenerated = 0;

  if (scheduleIndex >= 0) {
    const guaranteed = buildGuaranteedCandidate({
      document,
      currentLayouts,
      locked,
      generationStyle,
      archetype: selectedArchetype,
      headlineText,
      bodyText,
      subheadlineText,
      captionText,
      hasLogo,
      recentLayouts
    });
    const candidate =
      guaranteed.candidate ??
      createCurrentLayoutCandidate(
        currentLayouts,
        document,
        selectedArchetype,
        generationStyle
      );
    const shouldPush = Boolean(
      guaranteed.candidate &&
        !areLayoutsIdentical(guaranteed.candidate.layouts, currentLayouts)
    );

    return {
      layouts: candidate.layouts,
      seed,
      generationStyle: candidate.generationStyle,
      archetype: candidate.archetype,
      headlineSize: candidate.headlineSize,
      bodyBoxMode: candidate.bodyBoxMode,
      imageMode: candidate.imageMode,
      mainAxis: candidate.signature.mainAxis,
      textImageBalance: candidate.signature.textImageBalance,
      intensity: candidate.intensity,
      signature: candidate.signature,
      signatureHash: candidate.signatureHash,
      imageArea: candidate.imageArea,
      textArea: candidate.textArea,
      whitespaceRatio: candidate.whitespaceRatio,
      debug: {
        seed,
        scheduleIndex,
        selectedArchetype,
        builderUsed: guaranteed.builderUsed,
        candidatesGenerated: 1,
        validCandidates: guaranteed.candidate ? 1 : 0,
        selectedCandidate: guaranteed.candidate
          ? {
              archetype: guaranteed.candidate.archetype,
              score: guaranteed.candidate.score,
              headlineSize: guaranteed.candidate.headlineSize,
              bodyBoxMode: guaranteed.candidate.bodyBoxMode,
              imageMode: guaranteed.candidate.imageMode,
              intensity: guaranteed.candidate.intensity
            }
          : null,
        lockedElements: lockedElementIds,
        visuallyUniqueCandidates: guaranteed.candidate ? 1 : 0,
        selectedVisualDistance: guaranteed.candidate?.visualDistance ?? 0,
        signatureHash: guaranteed.candidate?.signatureHash ?? "",
        duplicateRejectedCount: 0,
        selectedCandidateScore:
          guaranteed.candidate?.score ?? Number.NEGATIVE_INFINITY,
        similarityPenalty: guaranteed.candidate?.similarityPenalty ?? 0,
        repairUsed: guaranteed.repairUsed,
        universalSafeLayoutUsed: guaranteed.universalSafeLayoutUsed,
        forcedMutationUsed: guaranteed.forcedMutationUsed,
        mutationSucceeded: guaranteed.mutationSucceeded,
        layoutValidBeforeRepair: guaranteed.layoutValidBeforeRepair,
        layoutValidAfterRepair: guaranteed.layoutValidAfterRepair,
        skipReason: shouldPush ? null : guaranteed.skipReason,
        fallbackUsed:
          guaranteed.universalSafeLayoutUsed || !guaranteed.layoutValidBeforeRepair,
        reasonIfFailed: shouldPush ? null : guaranteed.reasonIfFailed
      },
      shouldPush
    };
  }

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    candidatesGenerated += 1;
    const candidate = createCandidate({
      document,
      currentLayouts,
      locked,
      generationStyle,
      archetype: selectedArchetype,
      headlineText,
      subheadlineText,
      bodyText,
      captionText,
      hasLogo,
      recentLayouts
    });

    if (candidate) {
      candidates.push(candidate);
    }

    if (candidates.length >= CANDIDATE_COUNT) {
      break;
    }
  }

  const createDebug = (
    candidate: Candidate | null,
    fallbackUsed: boolean,
    reasonIfFailed: string | null,
    visuallyUniqueCandidates: number,
    duplicateRejectedCount: number,
    forcedMutationUsed: boolean,
    mutationSucceeded: boolean,
    skipReason: string | null
  ): GenerateLayoutDebug => ({
    seed,
    scheduleIndex,
    selectedArchetype,
    builderUsed: fallbackUsed ? "fallback-candidate" : "scored-candidates",
    candidatesGenerated,
    validCandidates: candidates.length,
    selectedCandidate: candidate
      ? {
          archetype: candidate.archetype,
          score: candidate.score,
          headlineSize: candidate.headlineSize,
          bodyBoxMode: candidate.bodyBoxMode,
          imageMode: candidate.imageMode,
          intensity: candidate.intensity
        }
      : null,
    lockedElements: lockedElementIds,
    visuallyUniqueCandidates,
    selectedVisualDistance: candidate?.visualDistance ?? 0,
    signatureHash: candidate?.signatureHash ?? "",
    duplicateRejectedCount,
    selectedCandidateScore: candidate?.score ?? Number.NEGATIVE_INFINITY,
    similarityPenalty: candidate?.similarityPenalty ?? 0,
    repairUsed: false,
    universalSafeLayoutUsed: false,
    forcedMutationUsed,
    mutationSucceeded,
    layoutValidBeforeRepair: Boolean(
      candidate && isGeneratedLayoutValid(candidate.layouts, document)
    ),
    layoutValidAfterRepair: Boolean(
      candidate && isGeneratedLayoutValid(candidate.layouts, document)
    ),
    skipReason,
    fallbackUsed,
    reasonIfFailed
  });

  const createResult = ({
    candidate,
    fallbackUsed,
    reasonIfFailed,
    duplicateRejectedCount,
    forcedMutationUsed,
    mutationSucceeded,
    skipReason,
    shouldPush
  }: {
    candidate: Candidate;
    fallbackUsed: boolean;
    reasonIfFailed: string | null;
    duplicateRejectedCount: number;
    forcedMutationUsed: boolean;
    mutationSucceeded: boolean;
    skipReason: string | null;
    shouldPush: boolean;
  }): GenerateLayoutResult => {
    return {
      layouts: candidate.layouts,
      seed,
      generationStyle: candidate.generationStyle,
      archetype: candidate.archetype,
      headlineSize: candidate.headlineSize,
      bodyBoxMode: candidate.bodyBoxMode,
      imageMode: candidate.imageMode,
      mainAxis: candidate.signature.mainAxis,
      textImageBalance: candidate.signature.textImageBalance,
      intensity: candidate.intensity,
      signature: candidate.signature,
      signatureHash: candidate.signatureHash,
      imageArea: candidate.imageArea,
      textArea: candidate.textArea,
      whitespaceRatio: candidate.whitespaceRatio,
      debug: createDebug(
        candidate,
        fallbackUsed,
        reasonIfFailed,
        candidates.length - duplicateRejectedCount,
        duplicateRejectedCount,
        forcedMutationUsed,
        mutationSucceeded,
        skipReason
      ),
      shouldPush
    };
  };

  const duplicateRejectedCount = candidates.filter(
    (candidate) =>
      candidate.visualDistance < 0.24 ||
      recentLayouts
        .slice(-5)
        .some((recent) => recent.signatureHash === candidate.signatureHash)
  ).length;

  const fallbackCandidates: Candidate[] = [];
  const collectFallbackCandidates = () => {
    if (fallbackCandidates.length > 0) {
      return fallbackCandidates;
    }

    for (let fallbackAttempt = 0; fallbackAttempt < 24; fallbackAttempt += 1) {
      const fallbackCandidate =
        createFallbackCandidate({
          document,
          currentLayouts,
          locked,
          generationStyle,
          archetype: selectedArchetype,
          headlineText,
          subheadlineText,
          captionText,
          hasLogo,
          recentLayouts
        }) ??
        createFallbackCandidate({
          document,
          currentLayouts,
          locked,
          generationStyle,
          archetype: "quiet-editorial",
          headlineText,
          subheadlineText,
          captionText,
          hasLogo,
          recentLayouts
        });

      if (fallbackCandidate) {
        fallbackCandidates.push(fallbackCandidate);
      }
    }

    return fallbackCandidates;
  };

  let selectedCandidate =
    candidates.length > 0 ? selectFarthestCandidate(candidates) : null;
  let fallbackUsed = false;
  let reasonIfFailed: string | null = null;
  let forcedMutationUsed = false;
  let mutationSucceeded = false;

  if (!selectedCandidate) {
    const fallbacks = collectFallbackCandidates();
    selectedCandidate =
      fallbacks.length > 0 ? selectFarthestCandidate(fallbacks) : null;
    fallbackUsed = Boolean(selectedCandidate);
    reasonIfFailed = selectedCandidate
      ? "No valid scored candidate; used fallback layout."
      : null;
  }

  if (
    selectedCandidate &&
    areLayoutsIdentical(selectedCandidate.layouts, currentLayouts)
  ) {
    forcedMutationUsed = true;
    const mutatedCandidate = forceMutateUnlockedElements({
      document,
      currentLayouts,
      baseCandidate: selectedCandidate,
      locked,
      headlineText,
      bodyText,
      recentLayouts
    });

    if (mutatedCandidate) {
      selectedCandidate = mutatedCandidate;
      mutationSucceeded = true;
    } else {
      const nonIdenticalCandidate = [
        ...candidates,
        ...collectFallbackCandidates()
      ]
        .filter(
          (candidate) => !areLayoutsIdentical(candidate.layouts, currentLayouts)
        )
        .sort((first, second) => second.score - first.score)[0];

      if (nonIdenticalCandidate) {
        selectedCandidate = nonIdenticalCandidate;
        fallbackUsed = fallbackCandidates.includes(nonIdenticalCandidate);
        reasonIfFailed = "Forced mutation failed; used best non-identical candidate.";
      }
    }
  }

  if (
    selectedCandidate &&
    !areLayoutsIdentical(selectedCandidate.layouts, currentLayouts)
  ) {
    return createResult({
      candidate: selectedCandidate,
      fallbackUsed,
      reasonIfFailed,
      duplicateRejectedCount,
      forcedMutationUsed,
      mutationSucceeded,
      skipReason: null,
      shouldPush: true
    });
  }

  const guaranteed = buildGuaranteedCandidate({
    document,
    currentLayouts,
    locked,
    generationStyle,
    archetype: selectedArchetype,
    headlineText,
    bodyText,
    subheadlineText,
    captionText,
    hasLogo,
    recentLayouts
  });

  if (
    guaranteed.candidate &&
    !areLayoutsIdentical(guaranteed.candidate.layouts, currentLayouts)
  ) {
    const candidate = guaranteed.candidate;

    return {
      layouts: candidate.layouts,
      seed,
      generationStyle: candidate.generationStyle,
      archetype: candidate.archetype,
      headlineSize: candidate.headlineSize,
      bodyBoxMode: candidate.bodyBoxMode,
      imageMode: candidate.imageMode,
      mainAxis: candidate.signature.mainAxis,
      textImageBalance: candidate.signature.textImageBalance,
      intensity: candidate.intensity,
      signature: candidate.signature,
      signatureHash: candidate.signatureHash,
      imageArea: candidate.imageArea,
      textArea: candidate.textArea,
      whitespaceRatio: candidate.whitespaceRatio,
      debug: {
        seed,
        scheduleIndex,
        selectedArchetype,
        builderUsed: guaranteed.builderUsed,
        candidatesGenerated,
        validCandidates: candidates.length + 1,
        selectedCandidate: {
          archetype: candidate.archetype,
          score: candidate.score,
          headlineSize: candidate.headlineSize,
          bodyBoxMode: candidate.bodyBoxMode,
          imageMode: candidate.imageMode,
          intensity: candidate.intensity
        },
        lockedElements: lockedElementIds,
        visuallyUniqueCandidates: candidates.length + 1,
        selectedVisualDistance: candidate.visualDistance,
        signatureHash: candidate.signatureHash,
        duplicateRejectedCount,
        selectedCandidateScore: candidate.score,
        similarityPenalty: candidate.similarityPenalty,
        repairUsed: guaranteed.repairUsed,
        universalSafeLayoutUsed: guaranteed.universalSafeLayoutUsed,
        forcedMutationUsed: guaranteed.forcedMutationUsed,
        mutationSucceeded: guaranteed.mutationSucceeded,
        layoutValidBeforeRepair: guaranteed.layoutValidBeforeRepair,
        layoutValidAfterRepair: guaranteed.layoutValidAfterRepair,
        skipReason: null,
        fallbackUsed: true,
        reasonIfFailed:
          "Scored candidates did not produce a usable new variant; guaranteed fallback was used."
      },
      shouldPush: true
    };
  }

  const noOpCandidate = createCurrentLayoutCandidate(
    currentLayouts,
    document,
    selectedArchetype,
    generationStyle
  );

  return createResult({
    candidate: noOpCandidate,
    fallbackUsed: true,
    reasonIfFailed: "No valid mutation or non-identical candidate was available.",
    duplicateRejectedCount,
    forcedMutationUsed,
    mutationSucceeded,
    skipReason: allMeaningfulElementsLocked(currentLayouts, locked)
      ? "Randomize skipped: all visible elements are locked."
      : "Randomize skipped: no valid mutation could be created without breaking bounds or overlaps.",
    shouldPush: false
  });
};
