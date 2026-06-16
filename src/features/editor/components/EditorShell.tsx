import { CanvasWorkspace } from "@/features/editor/components/CanvasWorkspace";
import { HistoryPanel } from "@/features/editor/components/HistoryPanel";
import { LeftPanel } from "@/features/editor/components/LeftPanel";
import { PropertiesPanel } from "@/features/editor/components/PropertiesPanel";
import { TopToolbar } from "@/features/editor/components/TopToolbar";

export function EditorShell() {
  return (
    <main className="flex h-screen min-h-0 flex-col overflow-hidden bg-white text-neutral-950">
      <TopToolbar />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <CanvasWorkspace />
        <PropertiesPanel />
      </div>
      <HistoryPanel />
    </main>
  );
}
