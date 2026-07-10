import { defineType, defineField } from "sanity";

export const posterGridBlock = defineType({
  name: "posterGrid",
  title: "Poster Grid",
  type: "object",
  icon: () => "🖼🖼",
  fields: [
    defineField({
      name: "items",
      title: "Posters",
      type: "array",
      validation: (Rule) => Rule.required().min(1).max(2),
      of: [
        {
          type: "object",
          name: "posterItem",
          title: "Poster",
          fields: [
            defineField({ name: "title", title: "Title", type: "string", validation: (Rule) => Rule.required() }),
            defineField({ name: "image", title: "Image", type: "imageWithAspect", validation: (Rule) => Rule.required() }),
          ],
          preview: {
            select: { title: "title", media: "image.asset" },
          },
        },
      ],
    }),
  ],
  preview: {
    select: { title: "items.0.title", media: "items.0.image.asset", count: "items.length" },
    prepare: ({ title, media, count }) => ({
      title: `Poster grid: ${title ?? ""}${count > 1 ? ` +${count - 1} more` : ""}`,
      media,
    }),
  },
});
