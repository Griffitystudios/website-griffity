import { defineType, defineField } from "sanity";

export const galleryBlock = defineType({
  name: "gallery",
  title: "Gallery",
  type: "object",
  icon: () => "▦",
  fields: [
    defineField({
      name: "images",
      title: "Images",
      type: "array",
      of: [{ type: "imageWithAspect" }],
      validation: (Rule) => Rule.required().min(2),
    }),
  ],
  preview: {
    select: { media: "images.0.asset", count: "images.length" },
    prepare: ({ media, count }) => ({ title: `Gallery (${count ?? 0} images)`, media }),
  },
});
