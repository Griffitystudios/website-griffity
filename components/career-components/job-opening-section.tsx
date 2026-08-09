"use client";

import { useState } from "react";
import { JobCard } from "./job-card";
import ApplicationModal from "./application-modal";
import { jobs, type Job } from "@/app/data/jobs-data";

export function JobOpeningsSection() {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  return (
    <section className="text-white py-16 md:py-24 px-6 md:px-10 mt-20 max-w-screen-3xl mx-auto">
      <div>
        <p className="text-primary text-sm sm:text-base font-semibold tracking-wider uppercase mb-2 sm:mb-5">
          [Open jobs]
        </p>
        <h2 className="text-white mb-4 text-6xl xl:text-7xl font-bold leading-tight">
          Current <span className="text-primary">openings,</span>
        </h2>
        <p className="text-sm md:text-base font-semibold mb-16">
          Send mail at{" "}
          <a href="mailto:hr@griffitystudios.com" className="text-primary hover:underline">
            hr@griffitystudios.com
          </a>{" "}
          for any inquiries.
        </p>

        {jobs.length === 0 ? (
          <div className="text-center py-10 border-t border-primary">
            <p className="text-2xl md:text-3xl font-semibold mb-4 mt-10">
              No new openings at the moment.
            </p>
            <p className="text-lg md:text-xl text-gray-400">
              But keep in touch! We&apos;re always looking for passionate individuals.
            </p>
          </div>
        ) : (
          <div>
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} onApply={setSelectedJob} />
            ))}
          </div>
        )}
      </div>

      <ApplicationModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </section>
  );
}