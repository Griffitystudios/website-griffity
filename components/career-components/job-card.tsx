"use client";

import { useState } from "react";
import type { Job } from "@/app/data/jobs-data";

interface JobCardProps {
  job: Job;
  onApply: (job: Job) => void;
}

export function JobCard({ job, onApply }: JobCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-t border-primary py-8 md:py-10">
      <div className="grid grid-cols-1 md:grid-cols-[1.3fr_0.5fr_0.7fr_0.5fr] gap-3 md:gap-6 items-start">
        <div>
          <h3 className="text-3xl md:text-4xl font-semibold text-white mb-2">
            {job.title}
          </h3>
          <p className="text-gray-400 text-sm md:text-base max-w-md leading-relaxed">
            {job.description}{" "}
            {!isOpen && (
              <button
                onClick={() => setIsOpen(true)}
                className="text-gray-200 font-semibold hover:text-primary transition-colors"
              >
                Read more…
              </button>
            )}
          </p>
        </div>

        <div className="pt-2">
          <span className="text-primary text-sm md:text-base tracking-wide uppercase">
            {job.type}
          </span>
        </div>

        <div className="pt-2">
          <span className="text-white text-sm md:text-base">{job.location}</span>
        </div>

        <div className="pt-2">
          <button
            onClick={() => onApply(job)}
            className="inline-flex items-center gap-2 text-primary text-sm md:text-base tracking-wide uppercase hover:gap-3 transition-all"
          >
            Apply now
                           <span className="w-4 h-4" >→</span>

          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
          <div>
            <h4 className="text-primary text-sm tracking-wide uppercase font-semibold mb-3">
              About the role
            </h4>
            <p className="text-gray-300 text-sm md:text-base leading-relaxed whitespace-pre-line">
              {job.aboutRole}
            </p>
          </div>

          <div>
            <h4 className="text-primary text-sm tracking-wide uppercase font-semibold mb-3">
              Key responsibilities
            </h4>
            <ul className="space-y-2">
              {job.responsibilities.map((item, i) => (
                <li key={i} className="text-gray-300 text-sm md:text-base leading-relaxed flex gap-2">
                  <span className="text-primary">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-primary text-sm tracking-wide uppercase font-semibold mb-3">
              Requirements
            </h4>
            <ul className="space-y-2">
              {job.requirements.map((item, i) => (
                <li key={i} className="text-gray-300 text-sm md:text-base leading-relaxed flex gap-2">
                  <span className="text-primary">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 flex flex-wrap gap-6 -mt-2">
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 text-sm hover:text-white transition-colors"
            >
              Show less
            </button>
            <button
              onClick={() => onApply(job)}
              className="text-primary text-sm font-semibold hover:underline"
            >
              Apply for this role →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}