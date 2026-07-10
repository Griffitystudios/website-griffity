import { defineType, defineField } from "sanity";

/**
 * Mirrors the frontend `ImageBlock` type:
 *   { src: string; aspect?: "16/9" | "4/3" | "3/4" | "21/9" | "1/1"; caption?: string; alt?: string }
 *
 * `asset` is a normal Sanity image — resolve to a URL on the frontend with
 * `@sanity/image-url` (see lib/toContentBlocks.ts).
 */
export const imageWithAspect = defineType({
  name: "imageWithAspect",
  title: "Image",
  type: "object",
  fields: [
    defineField({
      name: "asset",
      title: "Image",
      type: "image",
      options: { hotspot: true },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "alt",
      title: "Alt text",
      type: "string",
      description: "Accessibility description of the image.",
    }),
    defineField({
      name: "caption",
      title: "Caption",
      type: "string",
      description: "Optional caption shown under the image (e.g. 'AITC International — full brand system').",
    }),
    defineField({
      name: "aspect",
      title: "Aspect ratio",
      type: "string",
      options: {
        list: [
          { title: "16 / 9 (default)", value: "16/9" },
          { title: "4 / 3", value: "4/3" },
          { title: "3 / 4", value: "3/4" },
          { title: "21 / 9", value: "21/9" },
          { title: "1 / 1", value: "1/1" },
        ],
        layout: "radio",
      },
      initialValue: "16/9",
    }),
  ],
  preview: {
    select: { media: "asset", title: "caption", subtitle: "aspect" },
  },
});
