import type { GridSettings } from "@/entities/grid/gridTypes";

export type DocumentFormat = "a4";

export type DocumentOrientation = "portrait";

export type MeasurementUnit = "px";

export type DocumentSize = {
  width: number;
  height: number;
  unit: MeasurementUnit;
};

export type MvpDocument = {
  id: string;
  name: string;
  format: DocumentFormat;
  orientation: DocumentOrientation;
  size: DocumentSize;
  grid: GridSettings;
};
