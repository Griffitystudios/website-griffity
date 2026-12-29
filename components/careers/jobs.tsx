"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Job } from "@/lib/content";
import { InView } from "@/components/site/in-view";
import { ArrowRight, ChevronDown } from "@/components/site/icons";

export default function Jobs({ jobs }: { jobs: Job[] }) {
  const [open, setOpen] = useState<string | null>(null);

  // A shared link such as /careers#video-editor opens that job
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (jobs.some((j) => j.id === id)) setOpen(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [jobs]);

  return (
    <ul>
      {jobs.map((job) => {
        const isOpen = open === job.id;
        const details = [
          ["About the role", job.aboutRole.split(/\n+/)],
          ["Key responsibilities", job.responsibilities],
          ["Requirements", job.requirements],
        ].filter(([, items]) => items.length) as [string, string[]][];
        const button = "inline-flex flex-1 items-center justify-center gap-2.5 rounded-[17px] px-3 py-[15px] text-[15px] font-semibold leading-normal md:flex-none md:px-[30px] md:text-[17px]";
        return (
          <li key={job.id} id={job.id}>
            <InView amount={0.2}><div className="line-in"><div className="wrap py-9 md:py-14 xl:py-[76px]">
              <p className="rise flex flex-wrap gap-x-7 text-[15px] md:text-[18px]"><span className="font-semibold text-label">{job.type}</span><span className="font-medium text-soft">{job.location}</span></p>
              <div className="mt-5 flex flex-col gap-4 md:mt-9 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
                <h3 style={{ "--d": "120ms" } as React.CSSProperties} className="rise max-w-[720px] text-[62px] font-bold leading-[0.92] tracking-[-0.045em] md:text-[112px] xl:text-[140px]">{job.title}</h3>
                <div style={{ "--d": "260ms" } as React.CSSProperties} className="rise xl:w-[470px]">
                  <p className="text-[17px] font-medium leading-[1.45] md:text-[21px]">{job.description}</p>
                  <div className="mt-5 flex gap-2.5 md:mt-6 md:gap-3.5">
                    <Link href={`/careers/apply/${job.id}`} className={`${button} bg-gold text-navy hover:bg-[#e8b04a]`}>APPLY NOW <ArrowRight /></Link>
                    {details.length > 0 && (
                      <button type="button" aria-expanded={isOpen} aria-controls={`${job.id}-details`} onClick={() => setOpen(isOpen ? null : job.id)} className={`${button} border border-gold hover:text-label`}>
                        {isOpen ? "HIDE DETAILS" : "VIEW DETAILS"} <ChevronDown className={`h-5 w-5 text-gold transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div id={`${job.id}-details`} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className="mt-8 grid gap-7 border-t border-line pt-7 xl:mt-11 xl:grid-cols-3 xl:gap-11 xl:pt-9">
                    {details.map(([title, items]) => (
                      <div key={title}>
                        <h4 className="text-[20px] font-bold tracking-[-0.01em] md:text-[24px]">{title}</h4>
                        {title === "About the role" ? items.map((t) => <p key={t} className="mt-3 text-[15px] leading-[1.6] md:text-[17px]">{t}</p>) : <ul>{items.map((t) => <li key={t} className="mt-3 text-[15px] leading-[1.6] md:text-[17px]">{t}</li>)}</ul>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div></div></InView>
          </li>
        );
      })}
    </ul>
  );
}
