"use client";

import type { MouseEvent } from "react";
import {
  getFittedTextStyle,
  getVisibleLineCount
} from "@/entities/typography/textFit";
import type { LayoutBox } from "@/entities/element/elementTypes";
import { useEditorStore } from "@/features/editor/store/editorStore";

const getTextMeasureBox = (box: LayoutBox): LayoutBox =>
  (box.rotation ?? 0) === 0
    ? box
    : {
        ...box,
        width: box.height,
        height: box.width
      };

const getRotatedTextLayerStyle = (box: LayoutBox) => {
  const rotation = box.rotation ?? 0;

  if (rotation === 90) {
    return {
      width: `${box.height}px`,
      height: `${box.width}px`,
      transform: `translateX(${box.width}px) rotate(90deg)`,
      transformOrigin: "top left"
    };
  }

  if (rotation === -90) {
    return {
      width: `${box.height}px`,
      height: `${box.width}px`,
      transform: `translateY(${box.height}px) rotate(-90deg)`,
      transformOrigin: "top left"
    };
  }

  return {
    width: "100%",
    height: "100%"
  };
};

export function CanvasWorkspace() {
  const document = useEditorStore((state) => state.document);
  const elements = useEditorStore((state) => state.elements);
  const content = useEditorStore((state) => state.content);
  const selectedElementId = useEditorStore((state) => state.selectedElementId);
  const gridVisible = useEditorStore((state) => state.gridVisible);
  const selectElement = useEditorStore((state) => state.selectElement);
  const { grid, size } = document;
  const sortedElements = [...elements].sort(
    (first, second) =>
      (first.layout.zIndex ?? 2) - (second.layout.zIndex ?? 2)
  );

  const handleCanvasClick = () => {
    selectElement(null);
  };

  return (
    <section className="min-w-0 flex-1 overflow-auto bg-neutral-100 p-8">
      <div className="flex min-h-full min-w-full items-center justify-center">
        <div
          aria-label="A4 canvas"
          className="relative shrink-0 bg-white shadow-sm ring-1 ring-neutral-200"
          id="a4-export-target"
          onClick={handleCanvasClick}
          style={{
            width: `${size.width}px`,
            height: `${size.height}px`
          }}
        >
          {gridVisible ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute grid opacity-60"
              data-export-exclude="true"
              style={{
                inset: `${grid.margin}px`,
                columnGap: `${grid.gutter}px`,
                gridTemplateColumns: `repeat(${grid.columns}, minmax(0, 1fr))`
              }}
            >
              {Array.from({ length: grid.columns }).map((_, index) => (
                <div
                  className="h-full bg-sky-100 ring-1 ring-inset ring-sky-200"
                  key={index}
                />
              ))}
            </div>
          ) : null}

          {sortedElements.map((element) => {
            if (
              (element.type === "subheadline" && !content.subheadline.trim()) ||
              (element.type === "caption" && !content.caption.trim()) ||
              (element.type === "logo" && !content.logo.previewUrl) ||
              element.layout.width === 0 ||
              element.layout.height === 0
            ) {
              return null;
            }

            const isSelected = selectedElementId === element.id;
            const selectionClass = isSelected
              ? "ring-2 ring-neutral-950"
              : "ring-1 ring-transparent hover:ring-neutral-300";

            const handleElementClick = (
              event: MouseEvent<HTMLDivElement>
            ) => {
              event.stopPropagation();
              selectElement(element.id);
            };

            if (element.type === "image" || element.type === "logo") {
              const asset =
                element.type === "image" ? content.image : content.logo;
              const label =
                element.type === "image" ? "Image placeholder" : "Logo";

              return (
                <div
                  className={`absolute overflow-hidden border border-neutral-200 bg-neutral-50 ${selectionClass}`}
                  key={element.id}
                  onClick={handleElementClick}
                  style={{
                    left: `${element.layout.x}px`,
                    top: `${element.layout.y}px`,
                    width: `${element.layout.width}px`,
                    height: `${element.layout.height}px`
                  }}
                >
                  {element.locks.lockPosition ? (
                    <span
                      className="absolute right-2 top-2 z-10 border border-neutral-300 bg-white px-2 py-1 text-xs font-semibold text-neutral-700 shadow-sm"
                      data-export-exclude="true"
                    >
                      Lock
                    </span>
                  ) : null}
                  {asset.previewUrl ? (
                    <img
                      alt={asset.alt}
                      className={
                        element.type === "logo"
                          ? "h-full w-full object-contain p-1"
                          : "h-full w-full object-cover"
                      }
                      src={asset.previewUrl}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-4 text-center text-sm text-neutral-400">
                      {label}
                    </div>
                  )}
                </div>
              );
            }

            const textMeasureBox = getTextMeasureBox(element.layout);
            const typography =
              element.type === "headline"
                ? getFittedTextStyle(content.headline, "headline", textMeasureBox)
                : element.type === "subheadline"
                  ? getFittedTextStyle(
                      content.subheadline,
                      "subheadline",
                      textMeasureBox
                    )
                  : element.type === "caption"
                    ? getFittedTextStyle(content.caption, "caption", textMeasureBox)
                    : getFittedTextStyle(content.bodyText, "body", textMeasureBox);
            const visibleLineCount =
              element.type === "body"
                ? getVisibleLineCount(textMeasureBox, typography.lineHeight)
                : undefined;
            const bodyColumns =
              element.type === "body" ? element.layout.textColumns ?? 1 : 1;
            const isPosterWordSafe =
              element.layout.visualMode === "poster-band" ||
              element.layout.visualMode === "poster-spine" ||
              element.layout.visualMode === "poster-crop" ||
              element.layout.visualMode === "poster-label" ||
              element.layout.visualMode === "caption-technical" ||
              element.layout.visualMode === "caption-vertical-edge" ||
              element.layout.visualMode === "caption-small-label";
            const isPosterTextLayer =
              isPosterWordSafe || element.layout.visualMode?.startsWith("caption");
            const text =
              element.type === "headline"
                ? content.headline
                : element.type === "subheadline"
                  ? content.subheadline
                  : element.type === "caption"
                    ? content.caption
                    : content.bodyText;
            const placeholder =
              element.type === "headline"
                ? "Headline placeholder"
                : element.type === "subheadline"
                  ? "Subheadline placeholder"
                  : element.type === "caption"
                    ? "Caption placeholder"
                    : "Body text placeholder";

            return (
              <div
                className={`absolute overflow-hidden text-neutral-950 ${
                  isPosterTextLayer ? "bg-transparent" : "bg-white/70"
                } ${selectionClass}`}
                key={element.id}
                onClick={handleElementClick}
                style={{
                  left: `${element.layout.x}px`,
                  top: `${element.layout.y}px`,
                  width: `${element.layout.width}px`,
                  height: `${element.layout.height}px`,
                }}
              >
                {element.locks.lockPosition ? (
                  <span
                    className="absolute right-2 top-2 z-10 border border-neutral-300 bg-white px-2 py-1 text-xs font-semibold leading-none text-neutral-700 shadow-sm"
                    data-export-exclude="true"
                  >
                    Lock
                  </span>
                ) : null}
                <div
                  className="absolute left-0 top-0 overflow-hidden"
                  style={{
                    ...getRotatedTextLayerStyle(element.layout),
                    fontSize: `${typography.fontSize}px`,
                    lineHeight: `${typography.lineHeight}px`,
                    fontWeight: typography.fontWeight,
                    letterSpacing: typography.letterSpacing,
                    opacity: typography.opacity,
                    textShadow:
                      element.layout.visualMode === "poster-crop"
                        ? "0 1px 2px rgba(255,255,255,0.7)"
                        : undefined
                  }}
                >
                  {text ? (
                    <p
                      className={`m-0 whitespace-pre-wrap ${
                        isPosterWordSafe ? "" : "break-words"
                      }`}
                      style={
                        element.type === "body"
                          ? bodyColumns > 1
                            ? {
                                columnCount: bodyColumns,
                                columnGap: `${element.layout.columnGap ?? grid.gutter}px`,
                                height: "100%",
                                overflow: "hidden",
                                wordBreak: "normal",
                                overflowWrap: "normal",
                                hyphens: "none"
                              }
                            : {
                                display: "-webkit-box",
                                WebkitBoxOrient: "vertical",
                                WebkitLineClamp: visibleLineCount,
                                overflow: "hidden",
                                wordBreak: "normal",
                                overflowWrap: "normal",
                                hyphens: "none"
                              }
                          : {
                              wordBreak: "normal",
                              overflowWrap: isPosterWordSafe ? "normal" : "anywhere",
                              hyphens: "none"
                            }
                      }
                    >
                      {text}
                    </p>
                  ) : (
                    <p className="m-0 text-neutral-300">{placeholder}</p>
                  )}
                  {element.type === "body" && text ? (
                    <div
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t ${
                        isPosterTextLayer
                          ? "from-white/0 to-white/0"
                          : "from-white/95 to-white/0"
                      }`}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
