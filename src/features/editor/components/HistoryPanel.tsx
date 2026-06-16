"use client";

import { useEditorStore } from "@/features/editor/store/editorStore";

export function HistoryPanel() {
  const variants = useEditorStore((state) => state.variants);
  const currentVariantIndex = useEditorStore((state) => state.currentVariantIndex);
  const selectVariant = useEditorStore((state) => state.selectVariant);

  return (
    <footer className="flex h-24 shrink-0 items-center gap-3 border-t border-neutral-200 bg-white px-4">
      <div className="w-20 shrink-0 text-sm font-medium text-neutral-700">
        History
      </div>
      <div className="flex h-14 min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden pb-1">
        {variants.length === 0 ? (
          <div className="flex h-full flex-1 items-center border border-dashed border-neutral-300 bg-neutral-50 px-4 text-sm text-neutral-400">
            Generated variants will appear here.
          </div>
        ) : (
          variants.map((variant, index) => {
            const isActive = index === currentVariantIndex;

            return (
              <button
                className={`flex h-full min-w-44 shrink-0 flex-col justify-center border px-3 text-left text-xs transition ${
                  isActive
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100"
                }`}
                key={variant.id}
                onClick={() => selectVariant(index)}
                type="button"
              >
                <span className="font-semibold">Variant {index + 1}</span>
                <span
                  className={`truncate ${
                    isActive ? "text-neutral-300" : "text-neutral-400"
                  }`}
                  title={`${variant.generationStyle} · ${variant.archetype} · H${variant.headlineSize}`}
                >
                  {variant.generationStyle} · {variant.archetype} · H
                  {variant.headlineSize}
                </span>
                <span
                  className={`truncate ${
                    isActive ? "text-neutral-300" : "text-neutral-400"
                  }`}
                  title={`${variant.imageMode} · ${variant.bodyBoxMode}`}
                >
                  {variant.imageMode} · {variant.bodyBoxMode}
                </span>
              </button>
            );
          })
        )}
      </div>
    </footer>
  );
}
