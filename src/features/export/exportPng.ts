import type { MvpDocument } from "@/entities/document/documentTypes";
import type {
  LayoutBox,
  LayoutElement
} from "@/entities/element/elementTypes";
import {
  getFittedTextStyle
} from "@/entities/typography/textFit";
import type { EditorContentState } from "@/features/editor/store/editorStore";

const EXPORT_FILE_NAME = "layout-generator-a4.png";

type ExportLayoutToPngInput = {
  document: MvpDocument;
  elements: LayoutElement[];
  content: EditorContentState;
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

const drawCoverImage = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const boxRatio = width / height;
  const drawWidth = imageRatio > boxRatio ? height * imageRatio : width;
  const drawHeight = imageRatio > boxRatio ? height : width / imageRatio;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  context.restore();
};

const drawContainImage = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const boxRatio = width / height;
  const drawWidth = imageRatio > boxRatio ? width : height * imageRatio;
  const drawHeight = imageRatio > boxRatio ? width / imageRatio : height;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;

  context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
};

const wrapText = (
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) => {
  const lines: string[] = [];

  for (const sourceLine of text.split("\n")) {
    const words = sourceLine.split(" ");
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;

      if (context.measureText(testLine).width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }

    lines.push(currentLine);
  }

  return lines;
};

const drawWrappedText = (
  context: CanvasRenderingContext2D,
  text: string,
  element: LayoutElement
) => {
  if (element.type === "image" || element.type === "logo") {
    return;
  }

  const rotation = element.layout.rotation ?? 0;
  const textBox: LayoutBox =
    rotation === 0
      ? element.layout
      : {
          ...element.layout,
          width: element.layout.height,
          height: element.layout.width
        };
  const typography = getFittedTextStyle(text, element.type, textBox);
  const padding = 0;
  const maxWidth = textBox.width - padding * 2;
  const maxHeight = textBox.height;
  const textColumns =
    element.type === "body" ? element.layout.textColumns ?? 1 : 1;
  const columnGap = element.layout.columnGap ?? 16;
  const columnWidth =
    textColumns > 1
      ? Math.max(1, (maxWidth - columnGap * (textColumns - 1)) / textColumns)
      : maxWidth;

  context.save();
  context.beginPath();
  context.rect(
    element.layout.x,
    element.layout.y,
    element.layout.width,
    element.layout.height
  );
  context.clip();

  if (rotation === 90) {
    context.translate(element.layout.x + element.layout.width, element.layout.y);
    context.rotate(Math.PI / 2);
  } else if (rotation === -90) {
    context.translate(element.layout.x, element.layout.y + element.layout.height);
    context.rotate(-Math.PI / 2);
  } else {
    context.translate(element.layout.x, element.layout.y);
  }

  context.fillStyle = "#171717";
  context.globalAlpha = typography.opacity;
  context.font = `${typography.fontWeight} ${typography.fontSize}px Arial, Helvetica, sans-serif`;
  context.textBaseline = "top";
  if (element.layout.visualMode === "poster-crop") {
    context.shadowColor = "rgba(255, 255, 255, 0.7)";
    context.shadowBlur = 2;
    context.shadowOffsetY = 1;
  }

  const lines = wrapText(context, text, columnWidth);
  const linesPerColumn = Math.max(
    1,
    Math.floor(maxHeight / typography.lineHeight)
  );
  const maxLines =
    element.type === "body"
      ? linesPerColumn * textColumns
      : Math.floor(maxHeight / typography.lineHeight);
  const visibleLines = lines.slice(0, maxLines);

  if (element.type === "body" && lines.length > visibleLines.length) {
    const lastIndex = visibleLines.length - 1;

    visibleLines[lastIndex] = `${visibleLines[lastIndex].replace(/\s+$/, "")}...`;
  }

  visibleLines.forEach((line, index) => {
    const columnIndex =
      element.type === "body" && textColumns > 1
        ? Math.floor(index / linesPerColumn)
        : 0;
    const lineIndex =
      element.type === "body" && textColumns > 1
        ? index % linesPerColumn
        : index;

    context.fillText(
      line,
      padding + columnIndex * (columnWidth + columnGap),
      lineIndex * typography.lineHeight + padding
    );
  });

  context.restore();
};

export const exportLayoutToPng = async ({
  document,
  elements,
  content
}: ExportLayoutToPngInput) => {
  const canvas = window.document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas export context is unavailable.");
  }

  canvas.width = document.size.width;
  canvas.height = document.size.height;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const sortedElements = [...elements].sort(
    (first, second) =>
      (first.layout.zIndex ?? 2) - (second.layout.zIndex ?? 2)
  );

  for (const element of sortedElements) {
    if (
      (element.type === "subheadline" && !content.subheadline.trim()) ||
      (element.type === "caption" && !content.caption.trim()) ||
      element.layout.width === 0 ||
      element.layout.height === 0
    ) {
      continue;
    }

    if (element.type === "image" || element.type === "logo") {
      const asset = element.type === "logo" ? content.logo : content.image;

      if (asset.previewUrl) {
        const image = await loadImage(asset.previewUrl);
        if (element.type === "logo") {
          drawContainImage(
            context,
            image,
            element.layout.x,
            element.layout.y,
            element.layout.width,
            element.layout.height
          );
        } else {
          drawCoverImage(
            context,
            image,
            element.layout.x,
            element.layout.y,
            element.layout.width,
            element.layout.height
          );
        }
      }
      continue;
    }

    const text =
      element.type === "headline"
        ? content.headline
        : element.type === "subheadline"
          ? content.subheadline
          : element.type === "caption"
            ? content.caption
            : content.bodyText;
    drawWrappedText(context, text, element);
  }

  const dataUrl = canvas.toDataURL("image/png");
  const link = window.document.createElement("a");

  link.download = EXPORT_FILE_NAME;
  link.href = dataUrl;
  link.click();
};
