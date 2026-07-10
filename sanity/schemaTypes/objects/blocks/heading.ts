import { defineType, defineField } from "sanity";

export const headingBlock = defineType({
  name: "heading",
  title: "Heading",
  type: "object",
  icon: () => "H",
  fields: [
    defineField({
      name: "text",
      title: "Heading text",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: "text" },
    prepare: ({ title }) => ({ title: `Heading: ${title ?? ""}` }),
  },
});
