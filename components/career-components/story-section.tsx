"use client";
import Image from "next/image";
import { motion, useInView, type Variants  } from "framer-motion";
import { useRef } from "react";
import { Caveat } from "next/font/google";

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600", "700"],
});

export function StorySection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.4,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 1,
        ease: "easeOut",
      },
    },
  };

  return (
    <motion.section
      ref={ref}
      className="text-foreground py-16 md:py-24 px-6 md:px-10 mt-20"
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={containerVariants}
    >
      <div className="max-w-screen-3xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12 items-center">
        {/* Left Column: Text Content */}
        <motion.div
          className="flex flex-col justify-center col-span-3"
          variants={itemVariants}
        >
          <motion.p
            className="text-primary text-sm sm:text-base font-semibold tracking-wider uppercase mb-2 sm:mb-5"
            variants={itemVariants}
          >
            [ OUR STORY ]
          </motion.p>
          <motion.h2
            className="text-foreground text-6xl xl:text-7xl font-bold leading-tight mb-2"
            variants={itemVariants}
          >
            together with
          </motion.h2>
          <motion.h2
            className="text-primary text-6xl xl:text-7xl font-bold leading-tight mb-8"
            variants={itemVariants}
          >
            heart & soul
          </motion.h2>
          <motion.p
            className="text-lg md:text-xl leading-relaxed"
            variants={itemVariants}
          >
            At Griffity, we believe great things happen when passionate minds
            come together. We're more than colleagues — we're a family that
            dreams, creates, and grows side by side. Every idea we share, every
            laugh we exchange, and every challenge we overcome is part of our
            story — a story we're proud to write, together.
          </motion.p>
        </motion.div>

        {/* Right Column: Polaroid Photo Card */}
        <motion.div
          className="relative flex justify-center md:justify-end lg:col-span-2 w-full py-10"
          variants={itemVariants}
        >
       <motion.div
  className="relative bg-[#f2efe9] p-4 pb-6 rounded-sm shadow-2xl w-full max-w-[480px] rotate-[8deg]"
  whileHover={{ rotate: 4, scale: 1.02 }}
  transition={{ type: "spring", stiffness: 200, damping: 15 }}
>
  {/* Tape - translucent with zigzag top & bottom */}
  <div
    className="absolute -top-12 left-1/2 -translate-x-1/2 w-12 h-24 z-20 rotate-[10deg] bg-gradient-to-br from-amber-400/70 via-amber-500/60 to-amber-600/70 shadow-sm backdrop-blur-[0.5px]"
    style={{
      clipPath:
        "polygon(0% 12%, 10% 0%, 20% 12%, 30% 0%, 40% 12%, 50% 0%, 60% 12%, 70% 0%, 80% 12%, 90% 0%, 100% 12%, 100% 88%, 90% 100%, 80% 88%, 70% 100%, 60% 88%, 50% 100%, 40% 88%, 30% 100%, 20% 88%, 10% 100%, 0% 88%)",
    }}
  />

  {/* Photo with blue border */}
  <div className="relative rounded-[2px] overflow-hidden">
    <Image
      src="/images/careers/Life_at_griffity.jpg"
      alt="Group of team members collaborating at a table"
      width={760}
      height={520}
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      className="object-cover w-full h-auto"
    />
  </div>

  {/* Handwritten caption */}
  <p
    className={`${caveat.className} text-center text-2xl sm:text-3xl text-neutral-900 mt-2 -rotate-2`}
  >
    &nbsp;
  </p>
</motion.div>
        </motion.div>
      </div>
    </motion.section>
  );
}