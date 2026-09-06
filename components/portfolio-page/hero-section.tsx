"use client";

import Nav from "@/components/nav/Nav";
import { navConfig } from "@/config/nav";
import Image from "next/image";

export default function PortfolioHeroSection() {
  return (
    <header className="relative overflow-hidden pt-44 pb-14 lg:pt-80 lg:pb-16">
      <div className="absolute inset-0">
        <Image
          src="/images/careers/gardens.png"
          alt=""
          fill
          priority
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 bg-foreground/20" />

      <Nav {...navConfig} />

      <div className="relative max-w-7xl mx-auto px-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-16 h-px bg-primary" />
              <span className="font-poppins text-xl font-semibold tracking-[0.2em] text-primary uppercase">
                [Our Works]
              </span>
            </div>

            <h1 className="font-poppins text-6xl sm:text-7xl lg:text-8xl font-bold leading-[1.05] tracking-tight">
              <span className="text-white">Selected</span>
              <br />
              <span className="text-primary">Works</span>
            </h1>
          </div>

          <p className="font-poppins text-sm lg:text-base text-white max-w-[220px] lg:text-right lg:mb-2">
            A Selection Of Products, Brands, And Ideas We&apos;ve Brought To
            Life.
          </p>
        </div>
      </div>
    </header>
  );
}
