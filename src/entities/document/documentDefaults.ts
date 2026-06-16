import type { MvpDocument } from "@/entities/document/documentTypes";
import { DEFAULT_GRID_SETTINGS } from "@/entities/grid/gridDefaults";

export const A4_CANVAS_SIZE_PX = {
  width: 794,
  height: 1123
} as const;

export const DEFAULT_MVP_DOCUMENT: MvpDocument = {
  id: "mvp-a4-document",
  name: "Untitled Layout",
  format: "a4",
  orientation: "portrait",
  size: {
    width: A4_CANVAS_SIZE_PX.width,
    height: A4_CANVAS_SIZE_PX.height,
    unit: "px"
  },
  grid: DEFAULT_GRID_SETTINGS
};
