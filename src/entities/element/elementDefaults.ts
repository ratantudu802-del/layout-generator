import type { LayoutElement } from "@/entities/element/elementTypes";

export const DEFAULT_LAYOUT_ELEMENTS: LayoutElement[] = [
  {
    id: "headline",
    type: "headline",
    text: "",
    layout: {
      x: 48,
      y: 96,
      width: 420,
      height: 132,
      startColumn: 1,
      spanColumns: 7,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 2
    },
    locks: {
      lockPosition: false
    }
  },
  {
    id: "subheadline",
    type: "subheadline",
    text: "",
    layout: {
      x: 48,
      y: 244,
      width: 420,
      height: 86,
      startColumn: 1,
      spanColumns: 7,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 2
    },
    locks: {
      lockPosition: false
    }
  },
  {
    id: "body",
    type: "body",
    text: "",
    layout: {
      x: 48,
      y: 272,
      width: 306,
      height: 240,
      startColumn: 1,
      spanColumns: 5,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 2,
      textColumns: 1,
      columnGap: 16
    },
    locks: {
      lockPosition: false
    }
  },
  {
    id: "caption",
    type: "caption",
    text: "",
    layout: {
      x: 402,
      y: 706,
      width: 226,
      height: 52,
      startColumn: 7,
      spanColumns: 4,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 3,
      captionAnchor: "bottom",
      captionGap: 12
    },
    locks: {
      lockPosition: false
    }
  },
  {
    id: "image",
    type: "image",
    imageUrl: null,
    alt: "Uploaded layout image",
    layout: {
      x: 402,
      y: 272,
      width: 344,
      height: 420,
      startColumn: 7,
      spanColumns: 6,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 1
    },
    locks: {
      lockPosition: false
    }
  },
  {
    id: "logo",
    type: "logo",
    imageUrl: null,
    alt: "Uploaded logo",
    layout: {
      x: 48,
      y: 1020,
      width: 108,
      height: 54,
      startColumn: 1,
      spanColumns: 2,
      rotation: 0,
      orientation: "horizontal",
      visualMode: "normal",
      zIndex: 3
    },
    locks: {
      lockPosition: false
    }
  }
];
