/** Serialise JSON-LD so a value containing "</script>" cannot break out of the tag. */
export const jsonLdHtml = (data: unknown): { __html: string } => ({
  __html: JSON.stringify(data).replace(/</g, "\\u003c"),
});
