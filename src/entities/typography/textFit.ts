import type {
  LayoutBox,
  LayoutElementType
} from "@/entities/element/elementTypes";

export type FittedTextStyle = {
  fontSize: number;
  lineHeight: number;
  fontWeight: number;
  letterSpacing: string;
  opacity: number;
};

const HEADLINE_SIZES = [144, 89, 55, 34, 21] as const;
const POSTER_HEADLINE_SIZES = [144, 89, 55, 34] as const;
const SUBHEADLINE_SIZES = [34, 21, 13] as const;
const BODY_SIZES = [21, 13] as const;
const CAPTION_SIZES = [13, 8] as const;

const getLineHeight = (elementType: LayoutElementType, fontSize: number) =>
  Math.ceil(
    fontSize *
      (elementType === "headline"
        ? 1.12
        : elementType === "caption"
          ? 1.2
          : 1.25)
  );

const estimateLineCount = (text: string, box: LayoutBox, fontSize: number) => {
  if (!text.trim()) {
    return 1;
  }

  const averageCharacterWidth = fontSize * 0.54;
  const charactersPerLine = Math.max(
    1,
    Math.floor(box.width / averageCharacterWidth)
  );

  return text
    .split("\n")
    .reduce(
      (lineCount, line) =>
        lineCount + Math.max(1, Math.ceil(line.length / charactersPerLine)),
      0
    );
};

const estimateWordSafeLineCount = (
  text: string,
  box: LayoutBox,
  fontSize: number
) => {
  if (!text.trim()) {
    return 1;
  }

  const averageCharacterWidth = fontSize * 0.54;
  const charactersPerLine = Math.max(
    1,
    Math.floor(box.width / averageCharacterWidth)
  );

  return text.split("\n").reduce((lineCount, sourceLine) => {
    const words = sourceLine.trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return lineCount + 1;
    }

    let lines = 1;
    let currentLength = 0;

    for (const word of words) {
      const nextLength = currentLength === 0
        ? word.length
        : currentLength + 1 + word.length;

      if (nextLength <= charactersPerLine || currentLength === 0) {
        currentLength = nextLength;
      } else {
        lines += 1;
        currentLength = word.length;
      }
    }

    return lineCount + lines;
  }, 0);
};

const longestWordWidth = (text: string, fontSize: number) =>
  text
    .split(/\s+/)
    .reduce((width, word) => Math.max(width, word.length * fontSize * 0.54), 0);

const getColumnAwareBox = (
  box: LayoutBox,
  elementType: "headline" | "subheadline" | "body" | "caption"
): LayoutBox => {
  if (elementType !== "body" || (box.textColumns ?? 1) <= 1) {
    return box;
  }

  const textColumns = box.textColumns ?? 1;
  const columnGap = box.columnGap ?? 16;

  return {
    ...box,
    width: Math.max(1, (box.width - columnGap * (textColumns - 1)) / textColumns),
    height: box.height * textColumns
  };
};

const isPosterWordSafeMode = (box: LayoutBox) =>
  box.visualMode === "poster-band" ||
  box.visualMode === "poster-spine" ||
  box.visualMode === "poster-crop" ||
  box.visualMode === "poster-label" ||
  box.visualMode === "caption-technical" ||
  box.visualMode === "caption-vertical-edge" ||
  box.visualMode === "caption-small-label";

const getTextRoleStyle = (
  elementType: "headline" | "subheadline" | "body" | "caption"
) => ({
  fontWeight:
    elementType === "headline" ? 700 : elementType === "subheadline" ? 500 : 400,
  letterSpacing: elementType === "caption" ? "0.06em" : "0",
  opacity: elementType === "caption" ? 0.76 : 1
});

export const getFittedTextStyle = (
  text: string,
  elementType: "headline" | "subheadline" | "body" | "caption",
  box: LayoutBox
): FittedTextStyle => {
  const measureBox = getColumnAwareBox(box, elementType);
  const sizes =
    elementType === "headline"
      ? isPosterWordSafeMode(box)
        ? POSTER_HEADLINE_SIZES
        : HEADLINE_SIZES
      : elementType === "subheadline"
        ? SUBHEADLINE_SIZES
        : elementType === "caption"
          ? CAPTION_SIZES
          : BODY_SIZES;

  for (const fontSize of sizes) {
    const lineHeight = getLineHeight(elementType, fontSize);
    const wordSafeMode = isPosterWordSafeMode(box);
    const wordTooWide =
      wordSafeMode &&
      elementType === "headline" &&
      longestWordWidth(text, fontSize) > measureBox.width;
    const estimatedHeight =
      (wordSafeMode
        ? estimateWordSafeLineCount(text, measureBox, fontSize)
        : estimateLineCount(text, measureBox, fontSize)) * lineHeight;

    if (wordTooWide && box.visualMode !== "poster-crop") {
      continue;
    }

    if (estimatedHeight <= measureBox.height) {
      return {
        fontSize,
        lineHeight,
        ...getTextRoleStyle(elementType)
      };
    }
  }

  const smallestSize = sizes[sizes.length - 1];

  return {
    fontSize: smallestSize,
    lineHeight: getLineHeight(elementType, smallestSize),
    ...getTextRoleStyle(elementType)
  };
};

export const getVisibleLineCount = (box: LayoutBox, lineHeight: number) =>
  Math.max(1, Math.floor(box.height / lineHeight));
