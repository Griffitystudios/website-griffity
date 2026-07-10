import { defineType, defineField } from "sanity";

export const imageBlock = defineType({
  name: "contentImage",
  title: "Image",
  type: "object",
  icon: () => "🖼",
  fields: [
    defineField({
      name: "image",
      title: "Image",
      type: "imageWithAspect",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "width",
      title: "Width",
      type: "string",
      options: {
        list: [
          { title: "Full width", value: "full" },
          { title: "Half width", value: "half" },
        ],
        layout: "radio",
      },
      initialValue: "full",
    }),
  ],
  preview: {
    select: { media: "image.asset", title: "image.caption", subtitle: "width" },
    prepare: ({ media, title, subtitle }) => ({
      title: title || "Image block",
      subtitle,
      media,
    }),
  },
});
