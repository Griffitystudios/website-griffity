import { defineType, defineField } from "sanity";

export const paragraphBlock = defineType({
  name: "paragraph",
  title: "Paragraph",
  type: "object",
  icon: () => "¶",
  fields: [
    defineField({
      name: "text",
      title: "Body text",
      type: "text",
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: "text" },
    prepare: ({ title }) => ({ title: `Paragraph: ${(title ?? "").slice(0, 60)}` }),
  },
});
