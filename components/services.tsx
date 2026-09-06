"use client";

import {
    SERVICE_IMAGES,
    SERVICE_TABS,
    type ServiceImageKey,
} from "@/app/data/services-data";
import { AnimatePresence, motion, useInView } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

function ServiceArrowIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M4 12h16" />
            <path d="M12 6l8 6-8 6" />
        </svg>
    );
}

// --- Tab icons (Phosphor, bold style) ---
function WebAppIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
            <path d="M69.12,94.15,28.5,128l40.62,33.85a8,8,0,1,1-10.24,12.29l-48-40a8,8,0,0,1,0-12.29l48-40a8,8,0,0,1,10.24,12.3Zm176,27.7-48-40a8,8,0,1,0-10.24,12.3L227.5,128l-40.62,33.85a8,8,0,1,0,10.24,12.29l48-40a8,8,0,0,0,0-12.29ZM162.73,32.48a8,8,0,0,0-10.25,4.79l-64,176a8,8,0,0,0,4.79,10.26A8.14,8.14,0,0,0,96,224a8,8,0,0,0,7.52-5.27l64-176A8,8,0,0,0,162.73,32.48Z" />
        </svg>
    );
}

function MarketingIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
            <path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V48a8,8,0,0,1,16,0V156.69l50.34-50.35a8,8,0,0,1,11.32,0L128,132.69,180.69,80H160a8,8,0,0,1,0-16h40a8,8,0,0,1,8,8v40a8,8,0,0,1-16,0V91.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31l-56,56V200H224A8,8,0,0,1,232,208Z" />
        </svg>
    );
}

function ArtDesignIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
            <path d="M223.85,47.12a16,16,0,0,0-15-15c-12.58-.75-44.73.4-71.41,27.07L132.69,64H74.36A15.91,15.91,0,0,0,63,68.68L28.7,103a16,16,0,0,0,9.07,27.16l38.47,5.37,44.21,44.21,5.37,38.49a15.94,15.94,0,0,0,10.78,12.92,16.11,16.11,0,0,0,5.1.83A15.91,15.91,0,0,0,153,227.3L187.32,193A15.91,15.91,0,0,0,192,181.64V123.31l4.77-4.77C223.45,91.86,224.6,59.71,223.85,47.12ZM74.36,80h42.33L77.16,119.52,40,114.34Zm74.41-9.45a76.65,76.65,0,0,1,59.11-22.47,76.46,76.46,0,0,1-22.42,59.16L128,164.68,91.32,128ZM176,181.64,141.67,216l-5.19-37.17L176,139.31Zm-74.16,9.5C97.34,201,82.29,224,40,224a8,8,0,0,1-8-8c0-42.29,23-57.34,32.86-61.85a8,8,0,0,1,6.64,14.56c-6.43,2.93-20.62,12.36-23.12,38.91,26.55-2.5,36-16.69,38.91-23.12a8,8,0,1,1,14.56,6.64Z" />
        </svg>
    );
}

function ProductionIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
            <path d="M216,104H102.09L210,75.51a8,8,0,0,0,5.68-9.84l-8.16-30a15.93,15.93,0,0,0-19.42-11.13L35.81,64.74a15.75,15.75,0,0,0-9.7,7.4,15.51,15.51,0,0,0-1.55,12L32,111.56c0,.14,0,.29,0,.44v88a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V112A8,8,0,0,0,216,104ZM192.16,40l6,22.07-22.62,6L147.42,51.83Zm-66.69,17.6,28.12,16.24-36.94,9.75L88.53,67.37Zm-79.4,44.62-6-22.08,26.5-7L94.69,89.4ZM208,200H48V120H208v80Z" />
        </svg>
    );
}

function ThreeDModelingIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
            <path d="M232,48V88a8,8,0,0,1-16,0V56H184a8,8,0,0,1,0-16h40A8,8,0,0,1,232,48ZM72,200H40V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H72a8,8,0,0,0,0-16Zm152-40a8,8,0,0,0-8,8v32H184a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,224,160ZM32,96a8,8,0,0,0,8-8V56H72a8,8,0,0,0,0-16H32a8,8,0,0,0-8,8V88A8,8,0,0,0,32,96ZM188,167l-56,32a8,8,0,0,1-7.94,0L68,167A8,8,0,0,1,64,160V96a8,8,0,0,1,4-7l56-32a8,8,0,0,1,7.94,0l56,32a8,8,0,0,1,4,7v64A8,8,0,0,1,188,167ZM88.12,96,128,118.79,167.88,96,128,73.21ZM80,155.36l40,22.85V132.64L80,109.79Zm96,0V109.79l-40,22.85v45.57Z" />
        </svg>
    );
}

// Map each tab id to its icon component. Adjust the ids to match your actual data.
const TAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    "web-app": WebAppIcon,
    marketing: MarketingIcon,
    "art-design": ArtDesignIcon,
    production: ProductionIcon,
    "3d-modeling": ThreeDModelingIcon,
};

export default function Services() {
    const [activeTab, setActiveTab] = useState(SERVICE_TABS[0].id);
    const [activeItemImg, setActiveItemImg] = useState<ServiceImageKey>(
        SERVICE_TABS[0].items[0].img
    );
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: "-10% 0px" });

    const activeService =
        SERVICE_TABS.find((tab) => tab.id === activeTab) ?? SERVICE_TABS[0];

    useEffect(() => {
        setActiveItemImg(activeService.items[0].img);
    }, [activeService]);

    const activeImageSrc = SERVICE_IMAGES[activeItemImg];
    const activeItem = activeService.items.find(
        (item) => item.img === activeItemImg
    );

    const fadeUp = (delay = 0) => ({
        initial: { opacity: 0, y: 20 },
        animate: inView ? { opacity: 1, y: 0 } : {},
        transition: { duration: 0.6, delay },
    });

    return (
        <section
            id="services"
            aria-labelledby="services-heading"
            className="bg-white text-foreground"
        >
            <div
                ref={ref}
                className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28 xl:py-32 max-w-screen-3xl"
            >
                <motion.p
                    className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-6 sm:mb-8"
                    {...fadeUp(0)}
                >
                    [02-OUR SERVICES]
                </motion.p>

                <motion.h2
                    id="services-heading"
                    className="text-5xl sm:text-6xl md:text-7xl lg:text-[4.25rem] xl:text-[4.75rem] font-bold leading-[1.05] mb-8 sm:mb-10"
                    {...fadeUp(0.1)}
                >
                    <span>Bringing vision to </span>
                    <span className="text-primary">Life,</span>
                </motion.h2>

                {/* --- Tabs: small card style --- */}
                <motion.div {...fadeUp(0.2)}>
                    <div
                        className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3"
                        role="tablist"
                        aria-label="Service categories"
                    >
                        {SERVICE_TABS.map((tab) => {
                            const isActive = tab.id === activeTab;
                            const Icon = TAB_ICONS[tab.id] ?? WebAppIcon;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    role="tab"
                                    aria-selected={isActive}
                                    className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 sm:py-4 text-center transition-all duration-300 ${
                                        isActive
                                            ? "bg-primary border-primary text-black shadow-[0_0_16px_-4px_rgba(255,183,0,0.5)]"
                                            : "bg-transparent border-[#00324D]/15 text-[#00324D] hover:border-[#00324D]/30"
                                    }`}
                                >
                                    <Icon className="h-4 w-4 sm:h-8 sm:w-8" />
                                    <span className="text-[0.6rem] sm:text-[0.7rem] font-semibold tracking-[0.06em] uppercase leading-tight">
                                        {tab.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </motion.div>
                {/* --- End tabs --- */}

                <div
                    className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 xl:gap-16 mt-10 sm:mt-12 lg:mt-14 items-start"
                    role="tabpanel"
                >
                    <motion.div
                        key={activeService.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                    >
                        <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold tracking-wide uppercase mb-2">
                            {activeService.title}
                        </h3>
                        <p className="text-primary text-xs sm:text-sm font-medium tracking-[0.15em] uppercase mb-8 sm:mb-10">
                            {activeService.subtitle}
                        </p>

                        <ul className="divide-y divide-[#00324D]/10 overflow-visible">
                            {activeService.items.map((item) => {
                                const isSelected = item.img === activeItemImg;
                                return (
                                    <li key={item.img} className="overflow-visible">
                                        <button
                                            type="button"
                                            onClick={() => setActiveItemImg(item.img)}
                                            aria-pressed={isSelected}
                                            aria-expanded={isSelected}
                                            className={`group flex w-full min-w-0 items-center justify-between gap-3 py-4 sm:py-5 text-left text-xs sm:text-sm md:text-base font-light tracking-[0.08em] uppercase transition-colors ${
                                                isSelected
                                                    ? "text-primary"
                                                    : "text-[#00324D]/90 hover:text-[#00324D]"
                                            }`}
                                        >
                                            <span className="min-w-0 flex-1 pr-2">
                                                {item.name}
                                            </span>
                                            <ServiceArrowIcon
                                                className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-primary transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                                                    isSelected ? "rotate-90 lg:rotate-0" : ""
                                                }`}
                                            />
                                        </button>

                                        {/* Mobile accordion image — only below lg breakpoint */}
                                        <div className="lg:hidden">
                                            <AnimatePresence initial={false}>
                                                {isSelected && (
                                                    <motion.div
                                                        key="accordion-panel"
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.35, ease: "easeInOut" }}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="relative w-full aspect-[4/3] mb-4 rounded-lg overflow-hidden bg-[#00324D]/10">
                                                            <Image
                                                                src={SERVICE_IMAGES[item.img]}
                                                                alt={item.name}
                                                                fill
                                                                className="object-cover"
                                                                sizes="100vw"
                                                            />
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </motion.div>

                    {/* Desktop-only side image panel */}
                    <div className="hidden lg:block relative w-full lg:min-h-[520px] xl:min-h-[580px] bg-[#00324D]/10 overflow-hidden">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeItemImg}
                                initial={{ opacity: 0, scale: 1.02 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ duration: 0.35 }}
                                className="absolute inset-0"
                            >
                                <Image
                                    src={activeImageSrc}
                                    alt={activeItem?.name ?? "Service preview"}
                                    fill
                                    className="object-cover"
                                    sizes="50vw"
                                    priority={activeItemImg === SERVICE_TABS[0].items[0].img}
                                />
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </section>
    );
}