import { groq } from "next-sanity";

/** Fields shared by list + detail queries for a single image object. */
const imageWithAspectProjection = /* groq */ `{
  "src": asset.asset->url,
  "alt": alt,
  "caption": caption,
  "aspect": aspect,
}`;

/** Works grid / list page — only what the card needs. */
export const PROJECTS_LIST_QUERY = groq`
*[_type == "project" && !(_id in path("drafts.**"))] | order(coalesce(order, 999) asc, year desc) {
  "slug": slug.current,
  title,
  "category": category->title,
  "image": thumbnail.asset->url
}
`;

/** Single case study detail page. */
export const PROJECT_BY_SLUG_QUERY = groq`
*[_type == "project" && !(_id in path("drafts.**")) && slug.current == $slug][0]{
  "id": slug.current,
  tag,
  title,
  intro,
  client,
  services,
  compatibility,
  "codebase": codebase[]->{
    title,
    "logoUrl": logo.asset->url
  },
  "database": database[]->{
    title,
    "logoUrl": logo.asset->url
  },
  year,
  "category": category->title,
  role,
  tech,
  offsetTop,
  "thumbnail": thumbnail.asset->url,
  content[]{
    _key,
    _type,
    _type == "heading" => { text },
    _type == "subheading" => { text },
    _type == "paragraph" => { text },
    _type == "bulletList" => { label, bullets },
    _type == "contentImage" => {
      width,
      "image": image ${imageWithAspectProjection}
    },
    _type == "imagePair" => {
      "images": images[] ${imageWithAspectProjection}
    },
    _type == "textImage" => {
      text,
      bullets,
      imagePosition,
      "image": image ${imageWithAspectProjection}
    },
    _type == "quote" => { text, author },
    _type == "gallery" => {
      "images": images[] ${imageWithAspectProjection}
    },
    _type == "posterGrid" => {
      items[]{ title, "image": image ${imageWithAspectProjection} }
    }
  }
}
`;
/** Testimonials carousel — homepage section. */
export const TESTIMONIALS_QUERY = groq`
*[_type == "testimonial" && !(_id in path("drafts.**")) && isActive != false] | order(coalesce(order, 999) asc) {
  "_id": _id,
  quote,
  author,
  role,
  company,
  "avatarSrc": avatar.asset->url,
  "avatarAlt": avatar.alt,
  "logoSrc": companyLogo.asset->url,
  "logoAlt": companyLogo.alt
}
`;

export const PROJECT_SLUGS_QUERY = groq`
*[_type == "project" && defined(slug.current)][].slug.current
`;