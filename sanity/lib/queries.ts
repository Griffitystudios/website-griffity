import { groq } from "next-sanity";

/** Fields shared by list + detail queries for a single image object. */
const imageWithAspectProjection = /* groq */ `{
  "src": asset->url,
  "alt": alt,
  "caption": caption,
  "aspect": aspect,
}`;

/** Works grid / list page — only what the card needs. */
export const PROJECTS_LIST_QUERY = groq`
*[_type == "project"] | order(coalesce(order, 999) asc, year desc) {
  "id": slug.current,
  title,
  category,
  year,
  offsetTop,
  flowerType,
  bgClass,
  "thumbnail": thumbnail.asset->url
}
`;

/** Single case study detail page. */
export const PROJECT_BY_SLUG_QUERY = groq`
*[_type == "project" && slug.current == $slug][0]{
  "id": slug.current,
  tag,
  title,
  intro,
  client,
  services,
  year,
  category,
  role,
  tech,
  bgClass,
  offsetTop,
  flowerType,
  "thumbnail": thumbnail.asset->url,
  content[]{
    _type,
    _type == "heading" => { text },
    _type == "paragraph" => { text },
    _type == "image" => {
      width,
      "image": image ${imageWithAspectProjection}
    },
    _type == "imagePair" => {
      "images": images[] ${imageWithAspectProjection}
    },
    _type == "textImage" => {
      text,
      imagePosition,
      "image": image ${imageWithAspectProjection}
    },
    _type == "quote" => { text, author },
    _type == "gallery" => {
      "images": images[] ${imageWithAspectProjection}
    },
    _type == "posterGrid" => {
      items[]{ title, "image": image ${imageWithAspectProjection} }
    },
    _type == "flowerShowcase" => { flowerType, bgClass, isSpecial }
  }
}
`;

export const PROJECT_SLUGS_QUERY = groq`
*[_type == "project" && defined(slug.current)][].slug.current
`;
