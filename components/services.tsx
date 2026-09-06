"use client";

import { SERVICE_TABS } from "@/app/data/services-data";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useRef, useState } from "react";

function RowArrow({ expanded }: { expanded: boolean }) {
    if (expanded) {
        return (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 sm:h-6 sm:w-6 text-primary shrink-0"
                aria-hidden="true"
            >
                <path d="M12 5v14" />
                <path d="M5 12l7 7 7-7" />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 sm:h-6 sm:w-6 text-primary shrink-0"
            aria-hidden="true"
        >
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
        </svg>
    );
}

export default function Services() {
    const [expandedId, setExpandedId] = useState<string | null>(
        SERVICE_TABS[0].id
    );
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: "-10% 0px" });

    const fadeUp = (delay = 0) => ({
        initial: { opacity: 0, y: 20 },
        animate: inView ? { opacity: 1, y: 0 } : {},
        transition: { duration: 0.6, delay },
    });

    const toggleRow = (id: string) => {
        setExpandedId((current) => (current === id ? null : id));
    };

    return (
        <section
            id="services"
            aria-labelledby="services-heading"
            className="bg-[#EEEBE4] text-body"
        >
            <div
                ref={ref}
                className="container mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-24 max-w-screen-3xl"
            >
                <motion.p
                    className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-6 sm:mb-8"
                    {...fadeUp(0)}
                >
                    [02-OUR SERVICES]
                </motion.p>

                <motion.h2
                    id="services-heading"
                    className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[4.5rem] font-bold leading-[1.05] mb-6 sm:mb-8"
                    {...fadeUp(0.1)}
                >
                    <span className="text-body">Bringing vision to </span>
                    <span className="text-primary">Life,</span>
                </motion.h2>

                <div className="border-t border-body/15" />

                <div className="mt-0" role="list">
                    {SERVICE_TABS.map((tab, index) => {
                        const isExpanded = expandedId === tab.id;
                        const rowNumber = String(index + 1).padStart(2, "0");

                        return (
                            <div
                                key={tab.id}
                                role="listitem"
                                className="border-b border-body/15"
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleRow(tab.id)}
                                    aria-expanded={isExpanded}
                                    className={`group grid w-full grid-cols-[auto_1fr_auto] md:grid-cols-[72px_minmax(180px,260px)_1fr_auto] gap-x-4 sm:gap-x-6 md:gap-x-8 py-6 sm:py-8 md:py-10 px-2 sm:px-4 text-left transition-colors border-l-4 border-transparent hover:border-primary hover:bg-black/[0.04] ${
                                        isExpanded
                                            ? "items-start"
                                            : "items-center"
                                    }`}
                                >
                                    <span
                                        className={`text-sm sm:text-base font-light text-body/80 tabular-nums ${
                                            isExpanded
                                                ? "self-start"
                                                : "self-center"
                                        }`}
                                    >
                                        {rowNumber}
                                    </span>

                                    <span
                                        className={`font-bold uppercase tracking-tight text-body leading-none ${
                                            isExpanded
                                                ? "text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] self-start pt-0.5"
                                                : "text-xl sm:text-2xl md:text-3xl lg:text-4xl"
                                        }`}
                                    >
                                        {tab.label}
                                    </span>

                                    <div className="col-span-3 md:col-span-1 md:col-start-3 min-w-0">
                                        <p className="text-sm lg:text-base text-body/55 leading-relaxed max-w-xl">
                                            {tab.description}
                                        </p>

                                        <AnimatePresence initial={false}>
                                            {isExpanded && (
                                                <motion.ul
                                                    initial={{
                                                        height: 0,
                                                        opacity: 0,
                                                    }}
                                                    animate={{
                                                        height: "auto",
                                                        opacity: 1,
                                                    }}
                                                    exit={{
                                                        height: 0,
                                                        opacity: 0,
                                                    }}
                                                    transition={{
                                                        duration: 0.35,
                                                        ease: "easeInOut",
                                                    }}
                                                    className="overflow-hidden mt-4 sm:mt-5 border-t border-body/10"
                                                >
                                                    {tab.items.map((item) => (
                                                        <li
                                                            key={item.img}
                                                            className="border-b border-body/10 last:border-b-0"
                                                        >
                                                            <span className="block py-3.5 sm:py-4 text-xs sm:text-sm md:text-base font-medium tracking-[0.08em] uppercase text-body">
                                                                {item.name}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </motion.ul>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <span
                                        className={`shrink-0 ${
                                            isExpanded
                                                ? "self-start"
                                                : "self-center"
                                        }`}
                                    >
                                        <RowArrow expanded={isExpanded} />
                                    </span>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
