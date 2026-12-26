"use client";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { BiChevronDown } from "react-icons/bi";
import { fortune } from "@/fonts";
import Link from "next/link";
import Nav from "../nav/Nav";
import { navConfig } from "@/config/nav";

const HeroSectionCareers = () => {
  const navItems = [
    "about us",
    "services",
    "clients",
    "careers",
    "blogs",
    "contact us",
  ];
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className="relative h-screen w-full overflow-hidden">
      {/* Background video moved up by 20px */}
      <Image
        className="absolute top-0 left-0 w-full h-full object-cover z-10 transform -translate-y-5 "
        src="/images/careers/gardens.webp"
        layout="fill"
        objectFit="cover"
        title="Background video of Griffity brand elements"
        aria-hidden="true"
        alt={""}
      />

      {/* Animated gradient overlay at bottom */}
      {/* <motion.div
        initial={{ opacity: 0.4, y: 10 }}
        animate={{ opacity: 0.7, y: 0 }}
        transition={{
          duration: 3,
          ease: "easeInOut",
          repeat: Infinity,
          repeatType: "reverse",
        }}
        className="pointer-events-none absolute bottom-0 left-0 w-full h-40 z-20 bg-gradient-to-t from-secondary to-transparent"
      /> */}
      <div className="absolute bottom-0 left-0 right-0 h-full z-10 bg-gradient-to-b to-body from-[#00000040]" />

      <div className="px-4 sm:px-6 md:px-8 lg:px-12 xl:px-14 py-6 sm:py-8 md:py-10 flex flex-col mx-auto h-full relative z-30">
   <Nav {...navConfig} />
       
        <div className="flex items-center gap-5 h-full max-w-screen-3xl mx-auto">
          <div className="flex flex-col items-center ">
            <motion.p className="text-primary text-sm sm:text-base font-semibold tracking-wider uppercase mb-2 sm:mb-5">
              [ CAREERS ]
            </motion.p>
            <h2 className="text-4xl sm:text-5xl md:text-[4rem] xl:text-7xl 2xl:text-8xl font-medium leading-tight">
              one team.
            </h2>
            <h1
              className={`text-7xl xsm:text-8xl sm:text-9xl md:text-[9rem] xl:text-[180px] 2xl:text-[212px] font-medium text-primary ${fortune.className}`}
            >
              endless stories.
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-sm sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl  font-extralight"
            >
              together, we create. together, we shine.
            </motion.p>
          </div>
        </div>
        <div className="flex flex-col items-center  text-white">
          <div className="w-px h-16 bg-white mb-4 " />
          <p className="text-lg">Scroll to explore</p>
          <BiChevronDown className="w-6 h-6 mt-2 animate-bounce" />
        </div>
      </div>

     
    </header>
  );
};

export default HeroSectionCareers;
