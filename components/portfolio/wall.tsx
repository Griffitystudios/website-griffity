"use client";

import Link from "next/link";
import { useState } from "react";
import { projects, type Project } from "@/content/projects";
import Tile from "./tile";

const filters = ["All", "Web & app", "Art & design", "Production", "3D modeling"] as const;

/** Rows repeat: one full picture, two halves, a wide and a narrow, a narrow and a wide. */
function rows(list: Project[]) {
  const shapes = [["12"], ["6", "6"], ["7", "5"], ["5", "7"]];
  const out: { project: Project; span: string; row: number }[][] = [];
  for (let i = 0, r = 0; i < list.length; r++) {
    let shape = shapes[r % shapes.length];
    if (list.length - i < shape.length) shape = ["12"];
    out.push(shape.map((span, k) => ({ project: list[i + k], span, row: r })));
    i += shape.length;
  }
  return out;
}

const spans: Record<string, string> = { "12": "col-span-2 md:col-span-12", "6": "md:col-span-6", "7": "md:col-span-7", "5": "md:col-span-5" };

export default function Wall() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const available = filters.filter((f) => f === "All" || projects.some((p) => p.group === f));
  const list = filter === "All" ? projects : projects.filter((p) => p.group === filter);
  return (
    <>
      <div className="wrap flex flex-col gap-5 pb-8 pt-4 md:gap-6 md:pb-12 xl:flex-row xl:items-center xl:justify-between xl:pb-16">
        <p className="text-[16px] leading-[1.5] text-soft md:max-w-[400px] md:text-[19px]">A selection of products, brands, and ideas we’ve brought to life.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 md:gap-x-7">
          {available.map((f) => <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)} className={`border-b-2 pb-1 text-[16px] font-medium md:text-[19px] ${f === filter ? "border-gold text-label" : "border-transparent hover:text-label"}`}>{f}</button>)}
        </div>
      </div>
      <div className="mx-auto max-w-[1920px]" aria-live="polite">
        {rows(list).map((row) => (
          <div key={row[0].project.slug} className="grid grid-cols-2 md:grid-cols-12">
            {row.map(({ project, span }) => {
              const full = span === "12";
              const alone = full || row.some((r) => r.project.artwork); // on phones, line art gets a full row
              return <Tile key={project.slug} project={project} size={full ? "big" : "mid"} sizes={full ? "100vw" : "(min-width: 768px) 58vw, 100vw"} className={`${spans[span]} ${alone ? "max-md:col-span-2 max-md:h-[380px]" : "max-md:h-[270px]"} ${full ? "md:h-[58vw] md:max-h-[980px]" : "md:h-[56vw] md:max-h-[940px]"}`} />;
            })}
          </div>
        ))}
      </div>
      <section className="wrap pt-14 md:pt-24 xl:pt-[130px]">
        <p className="eyebrow">[EVERY PROJECT]</p>
        <ul className="mt-3 text-[27px] font-medium leading-[1.32] tracking-[-0.02em] md:mt-5 md:text-[42px] xl:text-[60px]">
          {projects.map((p, i) => (
            <li key={p.slug} className="inline"><Link href={`/portfolio/${p.slug}`} className="transition-colors hover:text-gold">{p.name}</Link>{i < projects.length - 1 && <span className="text-soft" aria-hidden>&nbsp; / </span>} </li>
          ))}
        </ul>
      </section>
    </>
  );
}
