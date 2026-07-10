import { defineType, defineField } from "sanity";

export const imagePairBlock = defineType({
  name: "imagePair",
  title: "Image Pair",
  type: "object",
  icon: () => "⬜⬜",
  fields: [
    defineField({
      name: "images",
      title: "Images",
      type: "array",
      of: [{ type: "imageWithAspect" }],
      validation: (Rule) => Rule.required().length(2).error("Exactly 2 images are required for a pair."),
    }),
  ],
  preview: {
    select: { media: "images.0.asset" },
    prepare: ({ media }) => ({ title: "Image pair", media }),
  },
});
