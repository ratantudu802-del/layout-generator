import type { ColumnPosition } from "@/entities/grid/gridTypes";

export type LayoutElementType =
  | "headline"
  | "subheadline"
  | "body"
  | "caption"
  | "image"
  | "logo";

export type LayoutElementId = LayoutElementType;

export type LayoutRotation = 0 | 90 | -90;

export type LayoutOrientation =
  | "horizontal"
  | "vertical-left"
  | "vertical-right";

export type LayoutVisualMode =
  | "normal"
  | "poster-band"
  | "poster-spine"
  | "poster-crop"
  | "poster-label"
  | "caption-technical"
  | "caption-vertical-edge"
  | "caption-small-label";

export type CaptionAnchor = "bottom" | "top" | "left" | "right";

export type LayoutBox = ColumnPosition & {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: LayoutRotation;
  orientation?: LayoutOrientation;
  visualMode?: LayoutVisualMode;
  allowOverlapWith?: LayoutElementId[];
  zIndex?: number;
  textColumns?: 1 | 2 | 3;
  columnGap?: number;
  captionAnchor?: CaptionAnchor;
  captionGap?: number;
};

export type PositionLockState = {
  lockPosition: boolean;
};

export type BaseLayoutElement = {
  id: LayoutElementId;
  type: LayoutElementType;
  layout: LayoutBox;
  locks: PositionLockState;
};

export type TextLayoutElement = BaseLayoutElement & {
  type: "headline" | "subheadline" | "body" | "caption";
  text: string;
};

export type ImageLayoutElement = BaseLayoutElement & {
  type: "image" | "logo";
  imageUrl: string | null;
  alt: string;
};

export type LayoutElement = TextLayoutElement | ImageLayoutElement;
