"use client";

import { MVP_TYPOGRAPHY } from "@/entities/typography/fibonacciScale";
import { useEditorStore } from "@/features/editor/store/editorStore";

const propertyRowClass =
  "flex items-center justify-between gap-4 border-b border-neutral-200 py-2 text-sm";

const readOnlyValueClass =
  "min-w-0 truncate text-right font-medium text-neutral-950";

export function PropertiesPanel() {
  const document = useEditorStore((state) => state.document);
  const content = useEditorStore((state) => state.content);
  const elements = useEditorStore((state) => state.elements);
  const selectedElementId = useEditorStore((state) => state.selectedElementId);
  const toggleLockPosition = useEditorStore(
    (state) => state.toggleLockPosition
  );
  const selectedElement = elements.find(
    (element) => element.id === selectedElementId
  );

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-neutral-200 bg-neutral-50">
      <section className="border-b border-neutral-200 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Properties
        </h2>
        {selectedElement ? (
          <p className="mt-3 text-sm leading-6 text-neutral-500">
            Inspecting the selected MVP element.
          </p>
        ) : (
          <p className="mt-3 text-sm leading-6 text-neutral-500">
            Select an element on the canvas to inspect its placement and lock
            state.
          </p>
        )}
      </section>

      {selectedElement ? (
        <section className="p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Element
          </h3>

          <div className="mt-3 border-t border-neutral-200 text-neutral-600">
            <div className={propertyRowClass}>
              <span>Element Type</span>
              <span className={`${readOnlyValueClass} capitalize`}>
                {selectedElement.type}
              </span>
            </div>

            {selectedElement.type === "image" || selectedElement.type === "logo" ? (
              <div className="border-b border-neutral-200 py-3">
                <span className="text-sm text-neutral-600">
                  {selectedElement.type === "logo" ? "Logo Preview" : "Image Preview"}
                </span>
                <div className="mt-2 h-32 overflow-hidden border border-neutral-200 bg-white">
                  {(selectedElement.type === "logo"
                    ? content.logo.previewUrl
                    : content.image.previewUrl) ? (
                    <img
                      alt={
                        selectedElement.type === "logo"
                          ? content.logo.alt
                          : content.image.alt
                      }
                      className={
                        selectedElement.type === "logo"
                          ? "h-full w-full object-contain p-3"
                          : "h-full w-full object-cover"
                      }
                      src={
                        selectedElement.type === "logo"
                          ? content.logo.previewUrl ?? ""
                          : content.image.previewUrl ?? ""
                      }
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                      {selectedElement.type === "logo"
                        ? "No logo selected"
                        : "No image selected"}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="border-b border-neutral-200 py-3">
                <span className="text-sm text-neutral-600">Text Content</span>
                <div className="mt-2 max-h-36 overflow-hidden border border-neutral-200 bg-white p-3 text-sm leading-5 text-neutral-950">
                  {selectedElement.type === "headline"
                    ? content.headline || "Empty headline"
                    : selectedElement.type === "subheadline"
                      ? content.subheadline || "Empty subheadline"
                      : selectedElement.type === "caption"
                        ? content.caption || "Empty caption"
                        : content.bodyText || "Empty body text"}
                </div>
              </div>
            )}

            <div className={propertyRowClass}>
              <span>Start Column</span>
              <span className={readOnlyValueClass}>
                {selectedElement.layout.startColumn}
              </span>
            </div>

            <div className={propertyRowClass}>
              <span>Span Columns</span>
              <span className={readOnlyValueClass}>
                {selectedElement.layout.spanColumns}
              </span>
            </div>

            <div className={propertyRowClass}>
              <span>Vertical Position</span>
              <span className={readOnlyValueClass}>
                {Math.round(selectedElement.layout.y)} px
              </span>
            </div>

            <div className={propertyRowClass}>
              <span>Size</span>
              <span className={readOnlyValueClass}>
                {Math.round(selectedElement.layout.width)} x{" "}
                {Math.round(selectedElement.layout.height)} px
              </span>
            </div>

            <div className={propertyRowClass}>
              <span>Rotation</span>
              <span className={readOnlyValueClass}>
                {selectedElement.layout.rotation ?? 0} deg
              </span>
            </div>

            <div className={propertyRowClass}>
              <span>Mode</span>
              <span
                className={readOnlyValueClass}
                title={selectedElement.layout.visualMode ?? "normal"}
              >
                {selectedElement.layout.visualMode ?? "normal"}
              </span>
            </div>

            <label className="mt-4 flex items-center justify-between gap-4 text-sm text-neutral-700">
              <span>Lock Position</span>
              <input
                checked={selectedElement.locks.lockPosition}
                className="h-4 w-4 accent-neutral-950"
                onChange={() => toggleLockPosition(selectedElement.id)}
                type="checkbox"
              />
            </label>
          </div>
        </section>
      ) : (
        <section className="p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Document State
          </h3>
          <div className="mt-3 space-y-2 text-sm text-neutral-700">
            <div className="flex items-center justify-between">
              <span>Format</span>
              <span className="font-medium text-neutral-950">
                {document.format.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Grid</span>
              <span className="font-medium text-neutral-950">
                {document.grid.columns}-column grid
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Scale</span>
              <span className="font-medium text-neutral-950">Fibonacci</span>
            </div>
          </div>
          <div className="mt-4 border border-dashed border-neutral-300 bg-white p-3 text-sm leading-6 text-neutral-500">
            Choose headline, body text, or image on the canvas to view read-only
            placement details.
          </div>
          <div className="mt-4 border border-neutral-200 bg-white p-3 text-xs leading-5 text-neutral-500">
            Text scale: {MVP_TYPOGRAPHY.body.fontSize} px body,{" "}
            {MVP_TYPOGRAPHY.headline.fontSize} px headline.
          </div>
        </section>
      )}
    </aside>
  );
}
