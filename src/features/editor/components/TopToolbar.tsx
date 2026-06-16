"use client";

import { useRef, useState } from "react";
import type {
  LayoutBox,
  LayoutElement,
  LayoutElementId
} from "@/entities/element/elementTypes";
import {
  generateLayout,
  type LayoutMemoryItem
} from "@/engine/layout/generateLayout";
import { exportLayoutToPng } from "@/features/export/exportPng";
import { useEditorStore } from "@/features/editor/store/editorStore";

const disabledButtonClass =
  "inline-flex h-9 cursor-not-allowed items-center justify-center border border-neutral-200 bg-neutral-50 px-3 text-sm font-medium text-neutral-400";

const activeButtonClass =
  "inline-flex h-9 items-center justify-center border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition hover:border-neutral-400 hover:bg-neutral-100 active:bg-neutral-200";

const gridButtonClass = (gridVisible: boolean) =>
  gridVisible
    ? "inline-flex h-9 items-center justify-center border border-sky-700 bg-sky-700 px-3 text-sm font-semibold text-white transition hover:bg-sky-800"
    : "inline-flex h-9 items-center justify-center border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100";

const getCurrentLayouts = (
  elements: LayoutElement[]
): Record<LayoutElementId, LayoutBox> =>
  elements.reduce(
    (layouts, element) => ({
      ...layouts,
      [element.id]: { ...element.layout }
    }),
    {} as Record<LayoutElementId, LayoutBox>
  );

const getLockedElementIds = (elements: LayoutElement[]): LayoutElementId[] =>
  elements
    .filter((element) => element.locks.lockPosition)
    .map((element) => element.id);

const createGenerationSeed = (counter: number) =>
  (Date.now() + counter * 2654435761) >>> 0;

type StressTestStatus = "idle" | "running" | "passed" | "failed";

export function TopToolbar() {
  const seedCounterRef = useRef(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [stressTestStatus, setStressTestStatus] =
    useState<StressTestStatus>("idle");
  const [stressTestMessage, setStressTestMessage] = useState("");
  const mvpDocument = useEditorStore((state) => state.document);
  const content = useEditorStore((state) => state.content);
  const elements = useEditorStore((state) => state.elements);
  const gridVisible = useEditorStore((state) => state.gridVisible);
  const generationStyle = useEditorStore((state) => state.generationStyle);
  const currentVariantIndex = useEditorStore((state) => state.currentVariantIndex);
  const variants = useEditorStore((state) => state.variants);
  const variantsCount = useEditorStore((state) => state.variants.length);
  const toggleGrid = useEditorStore((state) => state.toggleGrid);
  const pushVariant = useEditorStore((state) => state.pushVariant);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const canRandomize =
    content.headline.trim().length > 0 &&
    content.bodyText.trim().length > 0 &&
    Boolean(content.image.previewUrl);
  const canUndo = currentVariantIndex > 0;
  const canRedo =
    currentVariantIndex >= 0 && currentVariantIndex < variantsCount - 1;
  const canExport = canRandomize && !isExporting;
  const isDevelopment = process.env.NODE_ENV === "development";

  const getActiveVariantMemory = (): LayoutMemoryItem[] =>
    variants
      .slice(0, currentVariantIndex + 1)
      .slice(-20)
      .map((variant) => ({
        layouts: variant.layouts,
        generationStyle: variant.generationStyle,
        archetype: variant.archetype,
        headlineSize: variant.headlineSize,
        bodyBoxMode: variant.bodyBoxMode,
        imageMode: variant.imageMode,
        mainAxis: variant.mainAxis,
        textImageBalance: variant.textImageBalance,
        intensity: variant.intensity,
        signature: variant.signature,
        signatureHash: variant.signatureHash,
        imageArea: variant.imageArea,
        textArea: variant.textArea,
        whitespaceRatio: variant.whitespaceRatio
      }));

  const handleRandomize = () => {
    if (!canRandomize) {
      return;
    }

    const currentLayouts = getCurrentLayouts(elements);
    seedCounterRef.current += 1;
    const generationSeed = createGenerationSeed(seedCounterRef.current);
    const clickNumber = variants.length + 1;
    const result = generateLayout({
      document: mvpDocument,
      currentLayouts,
      lockedElementIds: getLockedElementIds(elements),
      seed: generationSeed,
      headlineText: content.headline,
      subheadlineText: content.subheadline,
      bodyText: content.bodyText,
      captionText: content.caption,
      hasLogo: Boolean(content.logo.previewUrl),
      generationStyle,
      recentLayouts: getActiveVariantMemory()
    });

    if (result.shouldPush) {
      pushVariant(result.layouts, {
        seed: result.seed,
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
    }

    const debugPayload = {
      clickNumber,
      seed: generationSeed,
      generationStyle: result.generationStyle,
      scheduleIndex: result.debug.scheduleIndex,
      lockedElements: result.debug.lockedElements,
      selectedArchetype: result.debug.selectedArchetype,
      builderUsed: result.debug.builderUsed,
      candidatesGenerated: result.debug.candidatesGenerated,
      validCandidates: result.debug.validCandidates,
      selectedCandidateScore: result.debug.selectedCandidateScore,
      similarityPenalty: result.debug.similarityPenalty,
      selectedVisualDistance: result.debug.selectedVisualDistance,
      signatureHash: result.debug.signatureHash,
      repairUsed: result.debug.repairUsed,
      universalSafeLayoutUsed: result.debug.universalSafeLayoutUsed,
      forcedMutationUsed: result.debug.forcedMutationUsed,
      mutationSucceeded: result.debug.mutationSucceeded,
      layoutValidBeforeRepair: result.debug.layoutValidBeforeRepair,
      layoutValidAfterRepair: result.debug.layoutValidAfterRepair,
      selectedCandidate: result.debug.selectedCandidate,
      fallbackUsed: result.debug.fallbackUsed,
      variantPushed: result.shouldPush,
      skipReason: result.debug.skipReason,
      reasonIfFailed: result.debug.reasonIfFailed
    };

    if (isDevelopment) {
      if (result.shouldPush) {
        console.log("[Layout Generator Randomize]", debugPayload);
      } else {
        console.warn("[Layout Generator Randomize]", debugPayload);
      }
    }
  };

  const handleStressTest = async () => {
    setStressTestStatus("running");
    setStressTestMessage("Stress test running...");

    await new Promise((resolve) => window.setTimeout(resolve, 0));

    try {
      const { runLayoutStressTest } = await import(
        "@/engine/layout/runLayoutStressTest"
      );
      const result = runLayoutStressTest({
        document: mvpDocument,
        currentLayouts: getCurrentLayouts(elements),
        content: {
          headline: content.headline,
          subheadline: content.subheadline,
          bodyText: content.bodyText,
          caption: content.caption,
          hasLogo: Boolean(content.logo.previewUrl)
        }
      });

      console.group("Layout Stress Test");
      console.table(result.details);
      console.groupEnd();

      if (result.passed) {
        setStressTestStatus("passed");
        setStressTestMessage("Stress test passed: all styles OK");
      } else {
        const failureReason =
          result.details.find((detail) => !detail.passed)?.failureReason ??
          "Unknown stress test failure.";

        setStressTestStatus("failed");
        setStressTestMessage(`Stress test failed: ${failureReason}`);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown stress test error.";

      console.group("Layout Stress Test");
      console.error(error);
      console.table([
        {
          testName: "Stress test runtime",
          expected: 1,
          actual: 0,
          passed: false,
          failureReason: message
        }
      ]);
      console.groupEnd();

      setStressTestStatus("failed");
      setStressTestMessage(`Stress test failed: ${message}`);
    }
  };

  const handleExportPng = async () => {
    if (!canExport) {
      return;
    }

    setExportError(null);
    setExportSuccess(false);
    setIsExporting(true);

    try {
      await exportLayoutToPng({
        document: mvpDocument,
        elements,
        content
      });
      setExportSuccess(true);
      window.setTimeout(() => setExportSuccess(false), 2200);
    } catch {
      setExportError("PNG export failed.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 text-neutral-950">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate text-base font-semibold">Layout Generator</h1>
        <span className="border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs font-medium text-neutral-600">
          A4
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          className={canRandomize ? activeButtonClass : disabledButtonClass}
          disabled={!canRandomize}
          onClick={handleRandomize}
          type="button"
        >
          Randomize
        </button>
        <button
          className={canUndo ? activeButtonClass : disabledButtonClass}
          disabled={!canUndo}
          onClick={undo}
          type="button"
        >
          Undo
        </button>
        <button
          className={canRedo ? activeButtonClass : disabledButtonClass}
          disabled={!canRedo}
          onClick={redo}
          type="button"
        >
          Redo
        </button>
        <button
          className={gridButtonClass(gridVisible)}
          onClick={toggleGrid}
          type="button"
        >
          {gridVisible ? "Grid On: Hide" : "Grid Off: Show"}
        </button>
        {isDevelopment ? (
          <button
            className={activeButtonClass}
            onClick={handleStressTest}
            type="button"
          >
            {stressTestStatus === "running" ? "Testing..." : "Stress Test"}
          </button>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center justify-end gap-3">
        {isDevelopment && stressTestMessage ? (
          <span
            className={`max-w-56 truncate text-xs font-medium ${
              stressTestStatus === "failed"
                ? "text-red-600"
                : stressTestStatus === "passed"
                  ? "text-emerald-700"
                  : "text-neutral-600"
            }`}
            title={stressTestMessage}
          >
            {stressTestMessage}
          </span>
        ) : null}
        {exportError ? (
          <span className="text-xs font-medium text-red-600">{exportError}</span>
        ) : null}
        {exportSuccess ? (
          <span className="text-xs font-medium text-emerald-700">
            PNG exported
          </span>
        ) : null}
        <button
          className={canExport ? activeButtonClass : disabledButtonClass}
          disabled={!canExport}
          onClick={handleExportPng}
          type="button"
        >
          {isExporting ? "Exporting..." : "Export PNG"}
        </button>
      </div>
    </header>
  );
}
