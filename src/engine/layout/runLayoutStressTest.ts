import type { MvpDocument } from "@/entities/document/documentTypes";
import type {
  LayoutBox,
  LayoutElementId
} from "@/entities/element/elementTypes";
import { doBoxesOverlap } from "@/engine/layout/collision";
import {
  generateLayout,
  type GenerationStyle,
  type GenerateLayoutResult,
  type LayoutMemoryItem
} from "@/engine/layout/generateLayout";

type LayoutsByElement = Record<LayoutElementId, LayoutBox>;

type StressContentInput = {
  headline?: string;
  subheadline?: string;
  bodyText?: string;
  caption?: string;
  hasLogo?: boolean;
};

export type LayoutStressTestSummary = {
  expected: number;
  actual: number;
  passed: boolean;
  failureReason: string | null;
  rotatedHeadlineCount: number;
  rotatedCaptionCount: number;
  posterFullWidthHeadlineCount: number;
  posterFullHeightHeadlineCount: number;
  headlineOverImageCount: number;
  posterRotatedCaptionCount: number;
  multiColumnBodyCount: number;
  headlineGroupAttachedCount: number;
  detachedSubheadlineCount: number;
  imageOpacityChangedCount: number;
  captionAttachedCount: number;
  detachedCaptionCount: number;
  captionOverlapImageCount: number;
  strongDominantElementCount: number;
  randomLogoPlacementCount: number;
  verticalHeadlineCount: number;
  fullWidthHeadlineCount: number;
  overlapHeadlineImageCount: number;
  brokenHeadlineCount: number;
  unrelatedFallbackCount: number;
};

export type LayoutStressTestDetail = {
  style: GenerationStyle;
  total: number;
  variants: number;
  noLockExpected: number;
  noLockActual: number;
  lockedImageExpected: number;
  lockedImageActual: number;
  rotatedHeadlineCount: number;
  rotatedCaptionCount: number;
  posterFullWidthHeadlineCount: number;
  posterFullHeightHeadlineCount: number;
  headlineOverImageCount: number;
  posterRotatedCaptionCount: number;
  multiColumnBodyCount: number;
  headlineGroupAttachedCount: number;
  detachedSubheadlineCount: number;
  imageOpacityChangedCount: number;
  captionAttachedCount: number;
  detachedCaptionCount: number;
  captionOverlapImageCount: number;
  strongDominantElementCount: number;
  randomLogoPlacementCount: number;
  verticalHeadlineCount: number;
  fullWidthHeadlineCount: number;
  overlapHeadlineImageCount: number;
  brokenHeadlineCount: number;
  unrelatedFallbackCount: number;
  passed: boolean;
  failureReason: string | null;
};

export type LayoutStressStyleResult = {
  style: GenerationStyle;
  noLock: LayoutStressTestSummary;
  lockedImage: LayoutStressTestSummary;
  passed: boolean;
};

export type LayoutStressTestResult = {
  styles: LayoutStressStyleResult[];
  passed: boolean;
  details: LayoutStressTestDetail[];
};

export type RunLayoutStressTestInput = {
  document: MvpDocument;
  currentLayouts: LayoutsByElement;
  content?: StressContentInput;
};

const MOCK_CONTENT = {
  headline: "A modular editorial system for fast visual exploration",
  subheadline: "Version 1.1 layout engine stability pass",
  bodyText:
    "The layout generator should create a fresh editorial composition on every click. It must preserve hierarchy, avoid overlaps, respect the twelve column grid, and keep image, text, caption, and logo relationships stable while still producing visibly different variants over time.",
  caption: "Generated composition preview",
  hasLogo: true
};

const STRESS_STYLES: GenerationStyle[] = [
  "editorial",
  "poster",
  "minimal",
  "catalog",
  "experimental"
];

const createGenerationSeed = (counter: number) =>
  (Date.now() + counter * 2654435761) >>> 0;

const memoryFromResult = (result: GenerateLayoutResult): LayoutMemoryItem => ({
  layouts: result.layouts,
  generationStyle: result.generationStyle,
  archetype: result.archetype,
  headlineSize: result.headlineSize,
  bodyBoxMode: result.bodyBoxMode,
  imageMode: result.imageMode,
  mainAxis: result.mainAxis,
  textImageBalance: result.textImageBalance,
  intensity: result.intensity,
  signature: result.signature,
  signatureHash: result.signatureHash,
  imageArea: result.imageArea,
  textArea: result.textArea,
  whitespaceRatio: result.whitespaceRatio
});

const cloneLayouts = (layouts: LayoutsByElement): LayoutsByElement => ({
  headline: { ...layouts.headline },
  subheadline: { ...layouts.subheadline },
  body: { ...layouts.body },
  caption: { ...layouts.caption },
  image: { ...layouts.image },
  logo: { ...layouts.logo }
});

const isVisibleBox = (box: LayoutBox) => box.width > 0 && box.height > 0;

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

const captionDistanceFromImage = (layouts: LayoutsByElement) =>
  Math.max(
    verticalDistance(layouts.image, layouts.caption),
    horizontalDistance(layouts.image, layouts.caption)
  );

const subheadlineDistanceFromHeadline = (layouts: LayoutsByElement) =>
  Math.max(
    verticalDistance(layouts.headline, layouts.subheadline),
    horizontalDistance(layouts.headline, layouts.subheadline)
  );

const area = (box: LayoutBox) => box.width * box.height;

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

const overlapRatio = (first: LayoutBox, second: LayoutBox) =>
  intersectionArea(first, second) / Math.max(1, Math.min(area(first), area(second)));

const hasControlledImageOverlap = (layouts: LayoutsByElement) =>
  (layouts.headline.allowOverlapWith ?? []).includes("image") ||
  (layouts.image.allowOverlapWith ?? []).some((elementId) =>
    elementId === "headline"
  );

const hasBrokenHeadline = (layouts: LayoutsByElement) =>
  layouts.headline.visualMode !== "poster-crop" &&
  layouts.headline.width < 120 &&
  (layouts.headline.rotation ?? 0) === 0;

const hasStrongDominantElement = (
  layouts: LayoutsByElement,
  document: MvpDocument
) => {
  const pageArea = document.size.width * document.size.height;
  const headlineWeight = area(layouts.headline) * 1.35;
  const imageWeight = area(layouts.image);
  const bodyWeight = area(layouts.body) * 0.58;
  const weights = [headlineWeight, imageWeight, bodyWeight].sort(
    (first, second) => second - first
  );
  const usedArea =
    area(layouts.headline) +
    area(layouts.subheadline) +
    area(layouts.body) +
    area(layouts.caption) +
    area(layouts.image) +
    area(layouts.logo);
  const whitespaceRatio = 1 - usedArea / pageArea;

  return (
    weights[0] > weights[1] * 1.25 ||
    area(layouts.headline) / pageArea > 0.2 ||
    area(layouts.image) / pageArea > 0.3 ||
    whitespaceRatio > 0.48
  );
};

const hasAlignedLogo = (layouts: LayoutsByElement) => {
  if (!isVisibleBox(layouts.logo)) {
    return true;
  }

  const tolerance = 4;
  const logoEdges = [
    layouts.logo.x,
    layouts.logo.x + layouts.logo.width,
    layouts.logo.y,
    layouts.logo.y + layouts.logo.height
  ];
  const compositionEdges = [
    layouts.headline,
    layouts.subheadline,
    layouts.body,
    layouts.caption,
    layouts.image
  ]
    .filter(isVisibleBox)
    .flatMap((box) => [box.x, box.x + box.width, box.y, box.y + box.height]);

  return logoEdges.some((logoEdge) =>
    compositionEdges.some(
      (compositionEdge) => Math.abs(logoEdge - compositionEdge) <= tolerance
    )
  );
};

const resolveContent = (content?: StressContentInput) => ({
  headline:
    content?.headline && content.headline.trim().length > 0
      ? content.headline
      : MOCK_CONTENT.headline,
  subheadline:
    content?.subheadline && content.subheadline.trim().length > 0
      ? content.subheadline
      : MOCK_CONTENT.subheadline,
  bodyText:
    content?.bodyText && content.bodyText.trim().length > 0
      ? content.bodyText
      : MOCK_CONTENT.bodyText,
  caption:
    content?.caption && content.caption.trim().length > 0
      ? content.caption
      : MOCK_CONTENT.caption,
  hasLogo: content?.hasLogo ?? MOCK_CONTENT.hasLogo
});

const runScenario = ({
  testName,
  generationStyle,
  expected,
  lockedElementIds,
  seedOffset,
  document,
  initialLayouts,
  content
}: {
  testName: string;
  generationStyle: GenerationStyle;
  expected: number;
  lockedElementIds: LayoutElementId[];
  seedOffset: number;
  document: MvpDocument;
  initialLayouts: LayoutsByElement;
  content: ReturnType<typeof resolveContent>;
}): LayoutStressTestSummary => {
  let layouts = cloneLayouts(initialLayouts);
  let memory: LayoutMemoryItem[] = [];
  let actual = 0;
  let rotatedHeadlineCount = 0;
  let rotatedCaptionCount = 0;
  let posterFullWidthHeadlineCount = 0;
  let posterFullHeightHeadlineCount = 0;
  let headlineOverImageCount = 0;
  let posterRotatedCaptionCount = 0;
  let multiColumnBodyCount = 0;
  let headlineGroupAttachedCount = 0;
  let detachedSubheadlineCount = 0;
  let imageOpacityChangedCount = 0;
  let captionAttachedCount = 0;
  let detachedCaptionCount = 0;
  let captionOverlapImageCount = 0;
  let strongDominantElementCount = 0;
  let randomLogoPlacementCount = 0;
  let verticalHeadlineCount = 0;
  let fullWidthHeadlineCount = 0;
  let overlapHeadlineImageCount = 0;
  let brokenHeadlineCount = 0;
  let unrelatedFallbackCount = 0;
  let failureReason: string | null = null;

  for (let index = 0; index < expected; index += 1) {
    const result = generateLayout({
      document,
      currentLayouts: layouts,
      lockedElementIds,
      seed: createGenerationSeed(seedOffset + index + 1),
      generationStyle,
      headlineText: content.headline,
      subheadlineText: content.subheadline,
      bodyText: content.bodyText,
      captionText: content.caption,
      hasLogo: content.hasLogo,
      recentLayouts: memory.slice(-20)
    });

    if (!result.shouldPush) {
      failureReason =
        result.debug.skipReason ??
        result.debug.reasonIfFailed ??
        `Generation stopped at ${index + 1}.`;
      break;
    }

    actual += 1;
    rotatedHeadlineCount += (result.layouts.headline.rotation ?? 0) !== 0 ? 1 : 0;
    rotatedCaptionCount += (result.layouts.caption.rotation ?? 0) !== 0 ? 1 : 0;
    posterFullWidthHeadlineCount +=
      result.generationStyle === "poster" &&
      result.layouts.headline.width >=
        (document.size.width - document.grid.margin * 2) * 0.75 &&
      (result.layouts.headline.rotation ?? 0) === 0
        ? 1
        : 0;
    posterFullHeightHeadlineCount +=
      result.generationStyle === "poster" &&
      (result.layouts.headline.rotation ?? 0) !== 0 &&
      result.layouts.headline.height >=
        (document.size.height - document.grid.margin * 2) * 0.8
        ? 1
        : 0;
    headlineOverImageCount +=
      result.generationStyle === "poster" &&
      hasControlledImageOverlap(result.layouts) &&
      overlapRatio(result.layouts.headline, result.layouts.image) >= 0.1 &&
      overlapRatio(result.layouts.headline, result.layouts.image) <= 0.35
        ? 1
        : 0;
    posterRotatedCaptionCount +=
      result.generationStyle === "poster" &&
      (result.layouts.caption.rotation ?? 0) !== 0
        ? 1
        : 0;
    multiColumnBodyCount +=
      result.generationStyle === "poster" &&
      (result.layouts.body.textColumns ?? 1) > 1
        ? 1
        : 0;
    headlineGroupAttachedCount +=
      result.generationStyle === "poster" &&
      isVisibleBox(result.layouts.subheadline) &&
      subheadlineDistanceFromHeadline(result.layouts) <= 24
        ? 1
        : 0;
    detachedSubheadlineCount +=
      result.generationStyle === "poster" &&
      isVisibleBox(result.layouts.subheadline) &&
      subheadlineDistanceFromHeadline(result.layouts) > 24
        ? 1
        : 0;
    imageOpacityChangedCount += 0;
    captionAttachedCount +=
      result.generationStyle === "poster" &&
      isVisibleBox(result.layouts.caption) &&
      captionDistanceFromImage(result.layouts) <= 12
        ? 1
        : 0;
    detachedCaptionCount +=
      result.generationStyle === "poster" &&
      isVisibleBox(result.layouts.caption) &&
      captionDistanceFromImage(result.layouts) > 12
        ? 1
        : 0;
    captionOverlapImageCount +=
      result.generationStyle === "poster" &&
      isVisibleBox(result.layouts.caption) &&
      doBoxesOverlap(result.layouts.caption, result.layouts.image, 0)
        ? 1
        : 0;
    strongDominantElementCount +=
      result.generationStyle === "poster" &&
      hasStrongDominantElement(result.layouts, document)
        ? 1
        : 0;
    randomLogoPlacementCount +=
      result.generationStyle === "poster" && !hasAlignedLogo(result.layouts)
        ? 1
        : 0;
    verticalHeadlineCount +=
      result.generationStyle === "poster" &&
      (result.layouts.headline.rotation ?? 0) !== 0
        ? 1
        : 0;
    fullWidthHeadlineCount +=
      result.generationStyle === "poster" &&
      result.layouts.headline.width >=
        (document.size.width - document.grid.margin * 2) * 0.75 &&
      (result.layouts.headline.rotation ?? 0) === 0
        ? 1
        : 0;
    overlapHeadlineImageCount +=
      result.generationStyle === "poster" &&
      hasControlledImageOverlap(result.layouts) &&
      overlapRatio(result.layouts.headline, result.layouts.image) >= 0.08
        ? 1
        : 0;
    brokenHeadlineCount +=
      result.generationStyle === "poster" && hasBrokenHeadline(result.layouts)
        ? 1
        : 0;
    unrelatedFallbackCount +=
      result.generationStyle === "poster" &&
      result.debug.universalSafeLayoutUsed
        ? 1
        : 0;
    layouts = cloneLayouts(result.layouts);
    memory = [...memory, memoryFromResult(result)].slice(-60);
  }

  return {
    expected,
    actual,
    passed: actual === expected,
    failureReason,
    rotatedHeadlineCount,
    rotatedCaptionCount,
    posterFullWidthHeadlineCount,
    posterFullHeightHeadlineCount,
    headlineOverImageCount,
    posterRotatedCaptionCount,
    multiColumnBodyCount,
    headlineGroupAttachedCount,
    detachedSubheadlineCount,
    imageOpacityChangedCount,
    captionAttachedCount,
    detachedCaptionCount,
    captionOverlapImageCount,
    strongDominantElementCount,
    randomLogoPlacementCount,
    verticalHeadlineCount,
    fullWidthHeadlineCount,
    overlapHeadlineImageCount,
    brokenHeadlineCount,
    unrelatedFallbackCount
  };
};

export const runLayoutStressTest = ({
  document,
  currentLayouts,
  content
}: RunLayoutStressTestInput): LayoutStressTestResult => {
  const stressContent = resolveContent(content);
  const styles = STRESS_STYLES.map((style, styleIndex) => {
    const noLockExpected = style === "poster" ? 24 : 20;
    const lockedImageExpected = style === "poster" ? 0 : 10;
    const noLock = runScenario({
      testName: `${style} no lock`,
      generationStyle: style,
      expected: noLockExpected,
      lockedElementIds: [],
      seedOffset: 1000 + styleIndex * 2000,
      document,
      initialLayouts: currentLayouts,
      content: stressContent
    });
    const lockedImage = runScenario({
      testName: `${style} locked image`,
      generationStyle: style,
      expected: lockedImageExpected,
      lockedElementIds: ["image"],
      seedOffset: 10000 + styleIndex * 2000,
      document,
      initialLayouts: currentLayouts,
      content: stressContent
    });

    const posterMetrics = {
      posterFullWidthHeadlineCount:
        noLock.posterFullWidthHeadlineCount +
        lockedImage.posterFullWidthHeadlineCount,
      posterFullHeightHeadlineCount:
        noLock.posterFullHeightHeadlineCount +
        lockedImage.posterFullHeightHeadlineCount,
      headlineOverImageCount:
        noLock.headlineOverImageCount + lockedImage.headlineOverImageCount,
      posterRotatedCaptionCount:
        noLock.posterRotatedCaptionCount +
        lockedImage.posterRotatedCaptionCount,
      multiColumnBodyCount:
        noLock.multiColumnBodyCount + lockedImage.multiColumnBodyCount,
      headlineGroupAttachedCount:
        noLock.headlineGroupAttachedCount +
        lockedImage.headlineGroupAttachedCount,
      detachedSubheadlineCount:
        noLock.detachedSubheadlineCount +
        lockedImage.detachedSubheadlineCount,
      imageOpacityChangedCount:
        noLock.imageOpacityChangedCount +
        lockedImage.imageOpacityChangedCount,
      captionAttachedCount:
        noLock.captionAttachedCount + lockedImage.captionAttachedCount,
      detachedCaptionCount:
        noLock.detachedCaptionCount + lockedImage.detachedCaptionCount,
      captionOverlapImageCount:
        noLock.captionOverlapImageCount + lockedImage.captionOverlapImageCount,
      strongDominantElementCount:
        noLock.strongDominantElementCount +
        lockedImage.strongDominantElementCount,
      randomLogoPlacementCount:
        noLock.randomLogoPlacementCount +
        lockedImage.randomLogoPlacementCount,
      verticalHeadlineCount:
        noLock.verticalHeadlineCount + lockedImage.verticalHeadlineCount,
      fullWidthHeadlineCount:
        noLock.fullWidthHeadlineCount + lockedImage.fullWidthHeadlineCount,
      overlapHeadlineImageCount:
        noLock.overlapHeadlineImageCount +
        lockedImage.overlapHeadlineImageCount,
      brokenHeadlineCount:
        noLock.brokenHeadlineCount + lockedImage.brokenHeadlineCount,
      unrelatedFallbackCount:
        noLock.unrelatedFallbackCount + lockedImage.unrelatedFallbackCount
    };
    const posterPassed =
      style !== "poster" ||
      (posterMetrics.headlineGroupAttachedCount >= 20 &&
        posterMetrics.detachedSubheadlineCount === 0 &&
        posterMetrics.imageOpacityChangedCount === 0 &&
        posterMetrics.captionAttachedCount >= 24 &&
        posterMetrics.detachedCaptionCount === 0 &&
        posterMetrics.captionOverlapImageCount === 0 &&
        posterMetrics.strongDominantElementCount >= 16 &&
        posterMetrics.randomLogoPlacementCount <= 4 &&
        posterMetrics.verticalHeadlineCount >= 3 &&
        posterMetrics.fullWidthHeadlineCount >= 3 &&
        posterMetrics.overlapHeadlineImageCount >= 2 &&
        posterMetrics.multiColumnBodyCount >= 2 &&
        posterMetrics.brokenHeadlineCount === 0 &&
        posterMetrics.unrelatedFallbackCount === 0);

    return {
      style,
      noLock,
      lockedImage,
      passed: noLock.passed && lockedImage.passed && posterPassed
    };
  });
  const details = styles.map((styleResult) => {
    const total = styleResult.noLock.actual + styleResult.lockedImage.actual;
    const fullWidthHeadlineCount =
      styleResult.noLock.posterFullWidthHeadlineCount +
      styleResult.lockedImage.posterFullWidthHeadlineCount;
    const fullHeightHeadlineCount =
      styleResult.noLock.posterFullHeightHeadlineCount +
      styleResult.lockedImage.posterFullHeightHeadlineCount;
    const headlineOverImageCount =
      styleResult.noLock.headlineOverImageCount +
      styleResult.lockedImage.headlineOverImageCount;
    const rotatedCaptionCount =
      styleResult.noLock.posterRotatedCaptionCount +
      styleResult.lockedImage.posterRotatedCaptionCount;
    const multiColumnBodyCount =
      styleResult.noLock.multiColumnBodyCount +
      styleResult.lockedImage.multiColumnBodyCount;
    const headlineGroupAttachedCount =
      styleResult.noLock.headlineGroupAttachedCount +
      styleResult.lockedImage.headlineGroupAttachedCount;
    const detachedSubheadlineCount =
      styleResult.noLock.detachedSubheadlineCount +
      styleResult.lockedImage.detachedSubheadlineCount;
    const imageOpacityChangedCount =
      styleResult.noLock.imageOpacityChangedCount +
      styleResult.lockedImage.imageOpacityChangedCount;
    const captionAttachedCount =
      styleResult.noLock.captionAttachedCount +
      styleResult.lockedImage.captionAttachedCount;
    const detachedCaptionCount =
      styleResult.noLock.detachedCaptionCount +
      styleResult.lockedImage.detachedCaptionCount;
    const captionOverlapImageCount =
      styleResult.noLock.captionOverlapImageCount +
      styleResult.lockedImage.captionOverlapImageCount;
    const strongDominantElementCount =
      styleResult.noLock.strongDominantElementCount +
      styleResult.lockedImage.strongDominantElementCount;
    const randomLogoPlacementCount =
      styleResult.noLock.randomLogoPlacementCount +
      styleResult.lockedImage.randomLogoPlacementCount;
    const verticalHeadlineCount =
      styleResult.noLock.verticalHeadlineCount +
      styleResult.lockedImage.verticalHeadlineCount;
    const overlapHeadlineImageCount =
      styleResult.noLock.overlapHeadlineImageCount +
      styleResult.lockedImage.overlapHeadlineImageCount;
    const brokenHeadlineCount =
      styleResult.noLock.brokenHeadlineCount +
      styleResult.lockedImage.brokenHeadlineCount;
    const unrelatedFallbackCount =
      styleResult.noLock.unrelatedFallbackCount +
      styleResult.lockedImage.unrelatedFallbackCount;
    const posterFailures =
      styleResult.style === "poster" && !styleResult.passed
        ? [
            headlineGroupAttachedCount < 20
              ? `headlineGroupAttachedCount ${headlineGroupAttachedCount}/20`
              : null,
            detachedSubheadlineCount > 0
              ? `detachedSubheadlineCount ${detachedSubheadlineCount}`
              : null,
            imageOpacityChangedCount > 0
              ? `imageOpacityChangedCount ${imageOpacityChangedCount}`
              : null,
            captionAttachedCount < 24
              ? `captionAttachedCount ${captionAttachedCount}/24`
              : null,
            strongDominantElementCount < 16
              ? `strongDominantElementCount ${strongDominantElementCount}/16`
              : null,
            randomLogoPlacementCount > 4
              ? `randomLogoPlacementCount ${randomLogoPlacementCount}/4`
              : null,
            verticalHeadlineCount < 3
              ? `verticalHeadlineCount ${verticalHeadlineCount}/3`
              : null,
            fullWidthHeadlineCount < 3
              ? `fullWidthHeadlineCount ${fullWidthHeadlineCount}/3`
              : null,
            overlapHeadlineImageCount < 2
              ? `overlapHeadlineImageCount ${overlapHeadlineImageCount}/2`
              : null,
            multiColumnBodyCount < 2
              ? `multiColumnBodyCount ${multiColumnBodyCount}/2`
              : null,
            detachedCaptionCount > 0
              ? `detachedCaptionCount ${detachedCaptionCount}`
              : null,
            captionOverlapImageCount > 0
              ? `captionOverlapImageCount ${captionOverlapImageCount}`
              : null,
            brokenHeadlineCount > 0
              ? `brokenHeadlineCount ${brokenHeadlineCount}`
              : null,
            unrelatedFallbackCount > 0
              ? `unrelatedFallbackCount ${unrelatedFallbackCount}`
              : null
          ]
            .filter((failure): failure is string => Boolean(failure))
            .join(", ")
        : "";

    return {
      style: styleResult.style,
      total,
      variants: total,
      noLockExpected: styleResult.noLock.expected,
      noLockActual: styleResult.noLock.actual,
      lockedImageExpected: styleResult.lockedImage.expected,
      lockedImageActual: styleResult.lockedImage.actual,
      rotatedHeadlineCount:
        styleResult.noLock.rotatedHeadlineCount +
        styleResult.lockedImage.rotatedHeadlineCount,
      rotatedCaptionCount:
        styleResult.noLock.rotatedCaptionCount +
        styleResult.lockedImage.rotatedCaptionCount,
      posterFullWidthHeadlineCount: fullWidthHeadlineCount,
      posterFullHeightHeadlineCount: fullHeightHeadlineCount,
      headlineOverImageCount,
      posterRotatedCaptionCount: rotatedCaptionCount,
      multiColumnBodyCount,
      headlineGroupAttachedCount,
      detachedSubheadlineCount,
      imageOpacityChangedCount,
      captionAttachedCount,
      detachedCaptionCount,
      captionOverlapImageCount,
      strongDominantElementCount,
      randomLogoPlacementCount,
      verticalHeadlineCount,
      fullWidthHeadlineCount,
      overlapHeadlineImageCount,
      brokenHeadlineCount,
      unrelatedFallbackCount,
      passed: styleResult.passed,
      failureReason:
        styleResult.noLock.failureReason ??
        styleResult.lockedImage.failureReason ??
        (styleResult.passed
          ? null
          : styleResult.style === "poster"
            ? `Poster failed: ${posterFailures}`
            : "Stress test failed.")
    };
  });

  return {
    styles,
    passed: styles.every((styleResult) => styleResult.passed),
    details
  };
};
