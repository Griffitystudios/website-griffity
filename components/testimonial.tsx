import { client } from "@/sanity/lib/client";
import { TESTIMONIALS_QUERY } from "@/sanity/lib/queries";
import TestimonialCarousel, { type TestimonialData } from "./TestimonialCarousel";

export default async function Testimonial() {
  const testimonials = await client.fetch<TestimonialData[]>(TESTIMONIALS_QUERY);

  return <TestimonialCarousel testimonials={testimonials} />;
}