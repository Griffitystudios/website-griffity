"use client";

import {
    WORK_FILTERS,
    WORK_PROJECTS,
    type WorkFilterId,
} from "@/app/data/works-data";
import Image from "next/image";
import { useMemo, useState } from "react";

export default function WorksGrid() {
    const [activeFilter, setActiveFilter] = useState<WorkFilterId>("all");

    const filteredProjects = useMemo(() => {
        if (activeFilter === "all") return WORK_PROJECTS;
        return WORK_PROJECTS.filter((project) => project.filter === activeFilter);
    }, [activeFilter]);

    return (
        <section aria-label="Portfolio projects" className="text-white -mt-2">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-12 sm:pb-16 max-w-screen-3xl">
                <div className="overflow-x-auto pb-4">
                    <div
                        className="flex gap-6 sm:gap-8 md:gap-10 lg:gap-12 min-w-max"
                        role="tablist"
                        aria-label="Project categories"
                    >
                        {WORK_FILTERS.map((filter) => {
                            const isActive = filter.id === activeFilter;
                            return (
                                <button
                                    key={filter.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveFilter(filter.id)}
                                    className={`shrink-0 text-[0.65rem] xs:text-xs sm:text-sm font-medium tracking-[0.1em] uppercase whitespace-nowrap pb-3 border-b-2 transition-colors duration-300 ${
                                        isActive
                                            ? "text-primary border-primary"
                                            : "text-muted/50 border-transparent hover:text-muted/80"
                                    }`}
                                >
                                    {filter.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="border-b border-primary/30 -mt-[2px] mb-6 sm:mb-8" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 sm:gap-x-6 lg:gap-x-8 gap-y-8 sm:gap-y-10 max-w-4xl lg:max-w-5xl mx-auto">
                    {filteredProjects.map((project, index) => (
                        <article
                            key={project.id}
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
                                    <h2 className="text-xs sm:text-sm font-semibold tracking-[0.08em] uppercase text-white">
                                        {project.title}
                                    </h2>
                                    <p className="text-primary text-[0.65rem] sm:text-xs font-medium tracking-[0.15em] uppercase mt-1">
                                        {project.categoryLabel}
                                    </p>
                                </div>
                                <p className="text-muted/60 text-xs sm:text-sm tracking-wider shrink-0">
                                    {project.number}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
