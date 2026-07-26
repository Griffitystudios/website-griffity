import { defineType, defineField } from "sanity";

export const bulletListBlock = defineType({
  name: "bulletList",
  title: "Bullet List",
  type: "object",
  icon: () => "•",
  fields: [
    defineField({
      name: "label",
      title: "List label (optional)",
      type: "string",
      description: "Optional small label above the bullets, e.g. 'What's included'.",
    }),
    defineField({
      name: "bullets",
      title: "Bullets",
      type: "array",
      of: [{ type: "string" }],
      validation: (Rule) => Rule.required().min(1),
    }),
  ],
  preview: {
    select: { title: "label", bullets: "bullets" },
    prepare: ({ title, bullets }) => ({
      title: title || `Bullet list (${bullets?.length ?? 0} items)`,
      subtitle: bullets?.slice(0, 3).join(" · "),
    }),
  },
});