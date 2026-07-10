import { defineType, defineField } from "sanity";

export const flowerShowcaseBlock = defineType({
  name: "flowerShowcase",
  title: "Flower Showcase",
  type: "object",
  icon: () => "❀",
  fields: [
    defineField({
      name: "flowerType",
      title: "Flower type",
      type: "string",
      description: "Must match a flowerType key supported by the PixelFlower component (e.g. red, yellow, yellow-tall).",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "bgClass",
      title: "Background class",
      type: "string",
      description: "Raw Tailwind class, e.g. bg-[#D4A017] or bg-blue-800/20.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "isSpecial",
      title: "Is special?",
      type: "boolean",
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: "flowerType", subtitle: "bgClass" },
    prepare: ({ title, subtitle }) => ({ title: `Flower showcase: ${title ?? ""}`, subtitle }),
  },
});
