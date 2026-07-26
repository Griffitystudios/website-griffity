import { defineType, defineField } from "sanity";

export const project = defineType({
  name: "project",
  title: "Project (Case Study)",
  type: "document",
  groups: [
    { name: "header", title: "Header", default: true },
    { name: "content", title: "Content" },
    { name: "meta", title: "Display / Meta" },
  ],
  fields: [
    // ───────────────────────── HEADER (matches Figma hero) ─────────────────────────
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "header",
      description: "Big hero title, e.g. 'Sattya Collective'.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "header",
      options: { source: "title", maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "intro",
      title: "Intro / subtitle",
      type: "text",
      group: "header",
      rows: 2,
      description: "Subheading under the title, e.g. 'A Selection Of Products, Brands, And Ideas We've Brought To Life.'",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "client",
      title: "Client",
      type: "string",
      group: "header",
      description: "Shown under CLIENT in the meta row, e.g. 'Sattya Media Arts Collective Pvt. Ltd.'",
    }),
    defineField({
      name: "services",
      title: "Services",
      type: "array",
      group: "header",
      of: [{ type: "string" }],
      description: "Bullet list shown under SERVICES, e.g. Website, Custom CRM, Maintenance & Support.",
    }),
    defineField({
      name: "compatibility",
      title: "Compatibility",
      type: "text",
      group: "header",
      rows: 3,
      description: "Short description of where the solution works, e.g. web browsers, desktop, mobile.",
    }),
    defineField({
      name: "codebase",
      title: "Codebase",
      type: "array",
      group: "header",
      of: [{ type: "reference", to: [{ type: "technology" }] }],
      description: "Select technologies used in the project codebase. Each technology can have its own logo.",
    }),
    defineField({
      name: "database",
      title: "Database",
      type: "array",
      group: "header",
      of: [{ type: "reference", to: [{ type: "technology" }] }],
      description: "Select database technologies used in the project. Each technology can have its own logo.",
    }),
    defineField({
      name: "year",
      title: "Year",
      type: "string",
      group: "header",
      description: "Shown under YEAR, e.g. '2026'.",
      validation: (Rule) => Rule.required(),
    }),

    // ───────────────────────── CONTENT (matches BlockRenderer) ─────────────────────────
 defineField({
      name: "content",
      title: "Content blocks",
      type: "array",
      group: "content",
      of: [
        { type: "heading" },
        { type: "subheading" },   // ← add
        { type: "paragraph" },
        { type: "bulletList" },   // ← add
        { type: "contentImage" },
        { type: "imagePair" },
        { type: "textImage" },
        { type: "quote" },
        { type: "gallery" },
        { type: "posterGrid" },
      ],
    }),

    // ───────────────────────── DISPLAY / GRID META ─────────────────────────
    defineField({
      name: "category",
      title: "Category",
      type: "reference",
      group: "meta",
      to: [{ type: "category" }],
      description: "Used for filtering the works grid. Choose from categories managed in Studio.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "thumbnail",
      title: "Thumbnail",
      type: "image",
      group: "meta",
      options: { hotspot: true },
      description: "Used on the works grid/list card.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "offsetTop",
      title: "Offset top (grid layout)",
      type: "boolean",
      group: "meta",
      initialValue: false,
    }),
    defineField({
      name: "order",
      title: "Sort order",
      type: "number",
      group: "meta",
      description: "Lower numbers appear first. Optional — omit to sort by year/creation date instead.",
    }),
    
  ],
  
preview: {
    select: {
      title: "title",
      media: "thumbnail",
      categoryTitle: "category.title",
    },
    prepare({ title, media, categoryTitle }) {
      return {
        title,
        subtitle: categoryTitle || "No category",
        media,
      };
    },
  },
});
