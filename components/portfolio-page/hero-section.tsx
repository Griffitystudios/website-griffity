"use client";

import Nav from "@/components/nav/Nav";
import { navConfig } from "@/config/nav";
import Image from "next/image";

export default function PortfolioHeroSection() {
    return (
        <header className="relative w-full min-h-[360px] sm:min-h-[400px] md:min-h-[420px] overflow-hidden">
            <Image
                src="/images/careers/gardens.png"
                alt=""
                fill
                priority
                className="object-cover"
                aria-hidden="true"
            />
            <div className="absolute inset-0 bg-body/75" />
            <div className="absolute inset-0 bg-gradient-to-b from-body/20 via-body/60 to-body" />

            <div className="relative z-20">
                <Nav {...navConfig} />
            </div>

            {/* Reserve space for fixed nav logo + menu */}
            <div className="relative z-10 h-24 sm:h-28 md:h-32" aria-hidden="true" />

            <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 md:pb-10 max-w-screen-3xl">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-end">
                    <div className="pt-2 sm:pt-4">
                        <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-6 sm:mb-8">
                            [ OUR WORKS ]
                        </p>
                        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[5.5rem] font-bold leading-[1.05]">
                            <span className="text-white">Selected </span>
                            <span className="text-primary">Works</span>
                        </h1>
                    </div>

                    <p className="text-muted/90 text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed max-w-md lg:ml-auto lg:text-right">
                        A Selection Of Products, Brands, And Ideas We&apos;ve
                        Brought To Life.
                    </p>
                </div>
            </div>
        </header>
    );
}
