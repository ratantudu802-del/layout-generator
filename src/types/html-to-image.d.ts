declare module "html-to-image" {
  export type Options = {
    cacheBust?: boolean;
    filter?: (node: HTMLElement) => boolean;
    pixelRatio?: number;
  };

  export function toPng(node: HTMLElement, options?: Options): Promise<string>;
}
