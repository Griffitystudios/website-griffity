import { defineType, defineField } from "sanity";

export const textImageBlock = defineType({
  name: "textImage",
  title: "Text + Image",
  type: "object",
  icon: () => "⬛⬜",
  fields: [
    defineField({
      name: "text",
      title: "Body text",
      type: "text",
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "bullets",
      title: "Bullets (optional)",
      type: "array",
      of: [{ type: "string" }],
      description: "Optional bullet list, rendered under the body text.",
    }),
    defineField({
      name: "image",
      title: "Image",
      type: "imageWithAspect",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "imagePosition",
      title: "Image position",
      type: "string",
      options: {
        list: [
          { title: "Left", value: "left" },
          { title: "Right", value: "right" },
        ],
        layout: "radio",
      },
      initialValue: "right",
    }),
  ],
  preview: {
    select: { media: "image.asset", title: "text", subtitle: "imagePosition" },
    prepare: ({ media, title, subtitle }) => ({
      title: `Text+Image (${subtitle}): ${(title ?? "").slice(0, 40)}`,
      media,
    }),
  },
});