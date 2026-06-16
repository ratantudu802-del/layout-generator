import { create } from "zustand";
import { DEFAULT_MVP_DOCUMENT } from "@/entities/document/documentDefaults";
import { DEFAULT_LAYOUT_ELEMENTS } from "@/entities/element/elementDefaults";
import type { MvpDocument } from "@/entities/document/documentTypes";
import type {
  ImageLayoutElement,
  LayoutBox,
  LayoutElement,
  LayoutElementId,
  TextLayoutElement
} from "@/entities/element/elementTypes";
import type {
  GenerationStyle,
  LayoutSignature
} from "@/engine/layout/generateLayout";

export type EditorVariant = {
  id: string;
  layouts: Record<LayoutElementId, LayoutBox>;
  createdAt: number;
  seed: number;
  generationStyle: GenerationStyle;
  archetype: string;
  headlineSize: LayoutSignature["headlineSize"];
  bodyBoxMode: LayoutSignature["bodyBoxMode"];
  imageMode: LayoutSignature["imageMode"];
  mainAxis: LayoutSignature["mainAxis"];
  textImageBalance: LayoutSignature["textImageBalance"];
  intensity: LayoutSignature["intensity"];
  signature: LayoutSignature;
  signatureHash: string;
  imageArea: number;
  textArea: number;
  whitespaceRatio: number;
};

export type EditorContentState = {
  headline: string;
  subheadline: string;
  bodyText: string;
  caption: string;
  image: {
    previewUrl: string | null;
    alt: string;
  };
  logo: {
    previewUrl: string | null;
    alt: string;
  };
};

export type EditorState = {
  document: MvpDocument;
  content: EditorContentState;
  elements: LayoutElement[];
  selectedElementId: LayoutElementId | null;
  gridVisible: boolean;
  generationStyle: GenerationStyle;
  variants: EditorVariant[];
  currentVariantIndex: number;
};

export type EditorActions = {
  setHeadline: (headline: string) => void;
  setSubheadline: (subheadline: string) => void;
  setBodyText: (bodyText: string) => void;
  setCaption: (caption: string) => void;
  setImage: (url: string | null, alt?: string) => void;
  setLogo: (url: string | null, alt?: string) => void;
  selectElement: (elementId: LayoutElementId | null) => void;
  setGenerationStyle: (style: GenerationStyle) => void;
  toggleGrid: () => void;
  toggleLockPosition: (elementId: LayoutElementId) => void;
  applyLayouts: (layouts: Record<LayoutElementId, LayoutBox>) => void;
  pushVariant: (
    layouts: Record<LayoutElementId, LayoutBox>,
    metadata: Omit<EditorVariant, "id" | "layouts" | "createdAt">
  ) => void;
  selectVariant: (variantIndex: number) => void;
  undo: () => void;
  redo: () => void;
};

export type EditorStore = EditorState & EditorActions;

const cloneElements = (elements: LayoutElement[]): LayoutElement[] =>
  elements.map((element) => ({
    ...element,
    layout: { ...element.layout },
    locks: { ...element.locks }
  }));

const createVariantId = () =>
  `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getLayoutsFromElements = (
  elements: LayoutElement[]
): Record<LayoutElementId, LayoutBox> =>
  elements.reduce(
    (layouts, element) => ({
      ...layouts,
      [element.id]: { ...element.layout }
    }),
    {} as Record<LayoutElementId, LayoutBox>
  );

const getInitialElements = () => cloneElements(DEFAULT_LAYOUT_ELEMENTS);

const getInitialContent = (elements: LayoutElement[]): EditorContentState => {
  const headlineElement = elements.find(
    (element): element is TextLayoutElement => element.type === "headline"
  );
  const subheadlineElement = elements.find(
    (element): element is TextLayoutElement => element.type === "subheadline"
  );
  const bodyElement = elements.find(
    (element): element is TextLayoutElement => element.type === "body"
  );
  const captionElement = elements.find(
    (element): element is TextLayoutElement => element.type === "caption"
  );
  const imageElement = elements.find(
    (element): element is ImageLayoutElement => element.type === "image"
  );
  const logoElement = elements.find(
    (element): element is ImageLayoutElement => element.type === "logo"
  );

  return {
    headline: headlineElement?.text ?? "",
    subheadline: subheadlineElement?.text ?? "",
    bodyText: bodyElement?.text ?? "",
    caption: captionElement?.text ?? "",
    image: {
      previewUrl: imageElement?.imageUrl ?? null,
      alt: imageElement?.alt ?? "Uploaded layout image"
    },
    logo: {
      previewUrl: logoElement?.imageUrl ?? null,
      alt: logoElement?.alt ?? "Uploaded logo"
    }
  };
};

const updateTextElement = (
  elements: LayoutElement[],
  type: "headline" | "subheadline" | "body" | "caption",
  text: string
) =>
  elements.map((element) =>
    element.type === type ? { ...element, text } : element
  );

const updateImageElement = (
  elements: LayoutElement[],
  type: "image" | "logo",
  url: string | null,
  alt: string
) =>
  elements.map((element) =>
    element.type === type ? { ...element, imageUrl: url, alt } : element
  );

const applyVariantLayouts = (
  elements: LayoutElement[],
  layouts: Record<LayoutElementId, LayoutBox>
) =>
  elements.map((element) => ({
    ...element,
    layout: { ...layouts[element.id] },
    locks: { ...element.locks }
  }));

const initialElements = getInitialElements();

export const useEditorStore = create<EditorStore>((set) => ({
  document: DEFAULT_MVP_DOCUMENT,
  content: getInitialContent(initialElements),
  elements: initialElements,
  selectedElementId: null,
  gridVisible: DEFAULT_MVP_DOCUMENT.grid.visible,
  generationStyle: "editorial",
  variants: [],
  currentVariantIndex: -1,

  setHeadline: (headline) =>
    set((state) => ({
      content: {
        ...state.content,
        headline
      },
      elements: updateTextElement(state.elements, "headline", headline)
    })),

  setSubheadline: (subheadline) =>
    set((state) => ({
      content: {
        ...state.content,
        subheadline
      },
      elements: updateTextElement(state.elements, "subheadline", subheadline)
    })),

  setBodyText: (bodyText) =>
    set((state) => ({
      content: {
        ...state.content,
        bodyText
      },
      elements: updateTextElement(state.elements, "body", bodyText)
    })),

  setCaption: (caption) =>
    set((state) => ({
      content: {
        ...state.content,
        caption
      },
      elements: updateTextElement(state.elements, "caption", caption)
    })),

  setImage: (url, alt = "Uploaded layout image") =>
    set((state) => ({
      content: {
        ...state.content,
        image: {
          previewUrl: url,
          alt
        }
      },
      elements: updateImageElement(state.elements, "image", url, alt)
    })),

  setLogo: (url, alt = "Uploaded logo") =>
    set((state) => ({
      content: {
        ...state.content,
        logo: {
          previewUrl: url,
          alt
        }
      },
      elements: updateImageElement(state.elements, "logo", url, alt)
    })),

  selectElement: (elementId) =>
    set(() => ({
      selectedElementId: elementId
    })),

  setGenerationStyle: (generationStyle) =>
    set(() => ({
      generationStyle
    })),

  toggleGrid: () =>
    set((state) => ({
      gridVisible: !state.gridVisible,
      document: {
        ...state.document,
        grid: {
          ...state.document.grid,
          visible: !state.gridVisible
        }
      }
    })),

  toggleLockPosition: (elementId) =>
    set((state) => ({
      elements: state.elements.map((element) =>
        element.id === elementId
          ? {
              ...element,
              locks: {
                ...element.locks,
                lockPosition: !element.locks.lockPosition
              }
            }
          : element
      )
    })),

  applyLayouts: (layouts) =>
    set((state) => ({
      elements: applyVariantLayouts(state.elements, layouts)
    })),

  pushVariant: (layouts, metadata) =>
    set((state) => {
      const nextElements = state.elements.map((element) => ({
        ...element,
        layout: element.locks.lockPosition
          ? { ...element.layout }
          : { ...layouts[element.id] },
        locks: { ...element.locks }
      }));
      const historyBase = state.variants.slice(
        0,
        state.currentVariantIndex + 1
      );
      const nextVariants = [
        ...historyBase,
        {
          id: createVariantId(),
          layouts: getLayoutsFromElements(nextElements),
          createdAt: Date.now(),
          ...metadata
        }
      ].slice(-60);

      return {
        elements: nextElements,
        variants: nextVariants,
        currentVariantIndex: nextVariants.length - 1
      };
    }),

  selectVariant: (variantIndex) =>
    set((state) => {
      const variant = state.variants[variantIndex];

      if (!variant) {
        return state;
      }

      return {
        currentVariantIndex: variantIndex,
        elements: applyVariantLayouts(state.elements, variant.layouts)
      };
    }),

  undo: () =>
    set((state) => {
      if (state.currentVariantIndex <= 0) {
        return state;
      }

      const nextIndex = state.currentVariantIndex - 1;
      const variant = state.variants[nextIndex];

      return {
        currentVariantIndex: nextIndex,
        elements: applyVariantLayouts(state.elements, variant.layouts)
      };
    }),

  redo: () =>
    set((state) => {
      if (state.currentVariantIndex >= state.variants.length - 1) {
        return state;
      }

      const nextIndex = state.currentVariantIndex + 1;
      const variant = state.variants[nextIndex];

      return {
        currentVariantIndex: nextIndex,
        elements: applyVariantLayouts(state.elements, variant.layouts)
      };
    })
}));
