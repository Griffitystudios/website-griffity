import { defineType, defineField } from "sanity";

export const subheadingBlock = defineType({
  name: "subheading",
  title: "Subheading",
  type: "object",
  icon: () => "H2",
  fields: [
    defineField({
      name: "text",
      title: "Subheading text",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: "text" },
    prepare: ({ title }) => ({ title: `Subheading: ${title ?? ""}` }),
  },
});