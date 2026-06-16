import type { DocumentSize } from "@/entities/document/documentTypes";
import type { LayoutBox } from "@/entities/element/elementTypes";
import type { GridSettings } from "@/entities/grid/gridTypes";

export type GridBoxInput = {
  grid: GridSettings;
  pageSize: DocumentSize;
  startColumn: number;
  spanColumns: number;
  y: number;
  height: number;
};

export const getColumnWidth = (
  grid: GridSettings,
  pageWidth: number
): number => {
  const contentWidth =
    pageWidth - grid.margin * 2 - grid.gutter * (grid.columns - 1);

  return contentWidth / grid.columns;
};

export const getColumnX = (
  grid: GridSettings,
  pageWidth: number,
  startColumn: number
): number => {
  const columnWidth = getColumnWidth(grid, pageWidth);
  const columnIndex = startColumn - 1;

  return grid.margin + columnIndex * (columnWidth + grid.gutter);
};

export const getColumnSpanWidth = (
  grid: GridSettings,
  pageWidth: number,
  spanColumns: number
): number => {
  const columnWidth = getColumnWidth(grid, pageWidth);

  return columnWidth * spanColumns + grid.gutter * (spanColumns - 1);
};

export const createGridLayoutBox = ({
  grid,
  pageSize,
  startColumn,
  spanColumns,
  y,
  height
}: GridBoxInput): LayoutBox => ({
  x: getColumnX(grid, pageSize.width, startColumn),
  y,
  width: getColumnSpanWidth(grid, pageSize.width, spanColumns),
  height,
  startColumn,
  spanColumns
});
