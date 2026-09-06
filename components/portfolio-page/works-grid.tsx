"use client";

import type { PortfolioProject } from "@/components/portfolio";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function WorksGrid({
  projects,
}: {
  projects: PortfolioProject[];
}) {
  const [activeCategory, setActiveCategory] = useState("all");
  const categories = useMemo(
    () => [...new Set(projects.map((project) => project.category))],
    [projects],
  );
  const filteredProjects =
    activeCategory === "all"
      ? projects
      : projects.filter((project) => project.category === activeCategory);

  return (
    <section aria-label="Portfolio projects" className="text-white mt-10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-12 sm:pb-16 max-w-screen-3xl">
        <div className="overflow-x-auto pb-4">
          <div
            className="flex gap-6 sm:gap-8 md:gap-10 lg:gap-12 min-w-max"
            role="tablist"
            aria-label="Project categories"
          >
            {["all", ...categories].map((category) => {
              const isActive = category === activeCategory;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`shrink-0 text-[0.65rem] xs:text-xs sm:text-sm font-medium tracking-[0.1em] uppercase whitespace-nowrap pb-3 border-b-2 transition-colors duration-300 ${
                    isActive
                      ? "text-primary border-primary"
                      : "text-foreground border-transparent hover:text-foreground/80"
                  }`}
                >
                  {category === "all" ? "ALL PROJECTS" : category}
                </button>
              );
            })}
          </div>
        </div>
        <div className="border-b border-primary/30 -mt-[2px] mb-6 sm:mb-8" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 sm:gap-x-6 lg:gap-x-8 gap-y-8 sm:gap-y-10 max-w-4xl lg:max-w-5xl mx-auto">
          {filteredProjects.map((project, index) => (
            <Link
              key={`${project.title}-${project.image}`}
              href={`/portfolio/${project.slug}`}
              className={index % 2 === 1 ? "md:mt-10 lg:mt-14" : ""}
            >
              <div className="relative w-full aspect-[4/5] max-w-[280px] sm:max-w-[300px] md:max-w-none mx-auto md:mx-0 bg-white/15 overflow-hidden">
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>

              <div className="mt-3 sm:mt-4 flex items-start justify-between gap-4 max-w-[280px] sm:max-w-[300px] md:max-w-none mx-auto md:mx-0">
                <div>
                  <h2 className="text-xs sm:text-sm lg:text-xl font-semibold tracking-[0.08em] uppercase text-foreground">
                    {project.title}
                  </h2>
                  <p className="text-primary text-[0.65rem] sm:text-xs font-medium tracking-[0.15em] uppercase mt-1">
                    {project.category}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
