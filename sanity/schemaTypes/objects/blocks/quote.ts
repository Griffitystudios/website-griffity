import { defineType, defineField } from "sanity";

export const quoteBlock = defineType({
  name: "quote",
  title: "Quote",
  type: "object",
  icon: () => "“",
  fields: [
    defineField({
      name: "text",
      title: "Quote text",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "author",
      title: "Author",
      type: "string",
      description: "e.g. 'Client, Ruby Homes'",
    }),
  ],
  preview: {
    select: { title: "text", subtitle: "author" },
    prepare: ({ title, subtitle }) => ({
      title: `“${(title ?? "").slice(0, 50)}”`,
      subtitle,
    }),
  },
});
