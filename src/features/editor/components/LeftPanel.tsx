"use client";

import type { ChangeEvent } from "react";
import { useEditorStore } from "@/features/editor/store/editorStore";
import type { GenerationStyle } from "@/engine/layout/generateLayout";

const generationStyleOptions: Array<{
  label: string;
  value: GenerationStyle;
}> = [
  { label: "Editorial", value: "editorial" },
  { label: "Poster", value: "poster" },
  { label: "Minimal", value: "minimal" },
  { label: "Catalog", value: "catalog" },
  { label: "Experimental", value: "experimental" }
];

export function LeftPanel() {
  const document = useEditorStore((state) => state.document);
  const generationStyle = useEditorStore((state) => state.generationStyle);
  const headline = useEditorStore((state) => state.content.headline);
  const subheadline = useEditorStore((state) => state.content.subheadline);
  const bodyText = useEditorStore((state) => state.content.bodyText);
  const caption = useEditorStore((state) => state.content.caption);
  const image = useEditorStore((state) => state.content.image);
  const logo = useEditorStore((state) => state.content.logo);
  const setHeadline = useEditorStore((state) => state.setHeadline);
  const setSubheadline = useEditorStore((state) => state.setSubheadline);
  const setBodyText = useEditorStore((state) => state.setBodyText);
  const setCaption = useEditorStore((state) => state.setCaption);
  const setImage = useEditorStore((state) => state.setImage);
  const setLogo = useEditorStore((state) => state.setLogo);
  const setGenerationStyle = useEditorStore(
    (state) => state.setGenerationStyle
  );

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      setImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      setImage(null);
      return;
    }

    setImage(URL.createObjectURL(file), file.name);
  };

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      setLogo(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      setLogo(null);
      return;
    }

    setLogo(URL.createObjectURL(file), file.name);
  };

  return (
    <aside className="flex w-72 shrink-0 flex-col overflow-y-auto border-r border-neutral-200 bg-neutral-50">
      <section className="border-b border-neutral-200 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Document
        </h2>
        <div className="mt-3 space-y-2 text-sm text-neutral-700">
          <div className="flex items-center justify-between">
            <span>Format</span>
            <span className="font-medium text-neutral-950">
              {document.format.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Orientation</span>
            <span className="font-medium capitalize text-neutral-950">
              {document.orientation}
            </span>
          </div>
        </div>
      </section>

      <section className="border-b border-neutral-200 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Grid
        </h2>
        <div className="mt-3 flex items-center justify-between text-sm text-neutral-700">
          <span>Columns</span>
          <span className="font-medium text-neutral-950">
            {document.grid.columns}
          </span>
        </div>
      </section>

      <section className="border-b border-neutral-200 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Generation Style
        </h2>
        <label className="mt-3 block">
          <span className="text-sm font-medium text-neutral-700">
            Style Mode
          </span>
          <select
            className="mt-1 h-10 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 outline-none transition focus:border-neutral-500"
            onChange={(event) =>
              setGenerationStyle(event.target.value as GenerationStyle)
            }
            value={generationStyle}
          >
            {generationStyleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Content
        </h2>
        <div className="mt-3 space-y-3">
          <label className="block">
            <span className="text-sm font-medium text-neutral-700">
              Headline
            </span>
            <input
              className="mt-1 h-10 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500"
              onChange={(event) => setHeadline(event.target.value)}
              placeholder="Enter headline"
              type="text"
              value={headline}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">
              Subheadline
            </span>
            <input
              className="mt-1 h-10 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500"
              onChange={(event) => setSubheadline(event.target.value)}
              placeholder="Enter subheadline"
              type="text"
              value={subheadline}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">
              Body Text
            </span>
            <textarea
              className="mt-1 min-h-28 w-full resize-none border border-neutral-300 bg-white px-3 py-2 text-sm leading-5 text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500"
              onChange={(event) => setBodyText(event.target.value)}
              placeholder="Enter body text"
              value={bodyText}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">
              Caption
            </span>
            <textarea
              className="mt-1 min-h-20 w-full resize-none border border-neutral-300 bg-white px-3 py-2 text-sm leading-5 text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-500"
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Enter caption"
              value={caption}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">Image</span>
            <input
              accept="image/*"
              className="mt-1 block w-full text-sm text-neutral-700 file:mr-3 file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
              onChange={handleImageChange}
              type="file"
            />
          </label>

          <div
            className="break-all border border-neutral-200 bg-white p-3 text-sm text-neutral-500"
            title={image.previewUrl ? image.alt : "No image selected"}
          >
            {image.previewUrl ? image.alt : "No image selected"}
          </div>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">Logo</span>
            <input
              accept="image/*"
              className="mt-1 block w-full text-sm text-neutral-700 file:mr-3 file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
              onChange={handleLogoChange}
              type="file"
            />
          </label>

          <div
            className="break-all border border-neutral-200 bg-white p-3 text-sm text-neutral-500"
            title={logo.previewUrl ? logo.alt : "No logo selected"}
          >
            {logo.previewUrl ? logo.alt : "No logo selected"}
          </div>
        </div>
      </section>
    </aside>
  );
}
