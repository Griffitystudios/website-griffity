import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import ApplyForm from "@/components/careers/apply-form";
import { ArrowRight, ChevronDown } from "@/components/site/icons";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { jobLd, jsonLdHtml } from "@/lib/json-ld";
import { getCareersPage, getCompany, getJobs, movedTo } from "@/lib/content";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const job = (await getJobs()).find((j) => j.id === id);
  if (!job) return {};
  return {
    title: `Apply for ${job.title} | Griffity Studios`,
    description: job.description,
    alternates: { canonical: `https://www.griffitystudios.com/careers/apply/${id}` },
  };
}

export default async function ApplyPage({ params }: Props) {
  const { id } = await params;
  const [jobs, contact, { photo1: team }] = await Promise.all([getJobs(), getCompany(), getCareersPage()]);
  const job = jobs.find((j) => j.id === id);
  if (!job) {
    const now = movedTo("jobs", id);
    if (now) permanentRedirect(`/careers/apply/${now}`);
    notFound();
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jobLd(job, contact))} />
      <SiteHeader />
      <SiteFestival calm>
      <main className="xl:bg-[linear-gradient(to_right,rgb(var(--card))_50%,transparent_50%)]">
        <div className="mx-auto max-w-[1440px] xl:grid xl:grid-cols-[600px_1fr] xl:bg-page">
          <section className="flex flex-col bg-card px-6 pb-8 pt-[112px] md:px-12 md:pb-11 md:pt-[150px] xl:pl-[66px] xl:pr-[50px] xl:pt-[190px]">
            <Link href="/careers#jobs" className="group -my-2 mb-6 inline-flex items-center gap-2.5 self-start py-2 text-[15px] font-medium hover:text-label md:mb-9 md:text-[17px]"><ArrowRight className="h-5 w-5 rotate-180 text-gold transition-transform group-hover:-translate-x-1" />Back to jobs</Link>
            <p className="eyebrow">[APPLY FOR]</p>
            <h1 className="mt-3 text-[72px] font-bold leading-[0.92] tracking-[-0.045em] md:mt-6 md:text-[108px] xl:text-[132px]">{job.title},</h1>
            <p className="mt-4 text-[17px] font-medium leading-[1.45] text-soft md:mt-6 md:text-[21px]">{job.description}</p>
            <p className="mt-3 text-[15px] font-semibold md:mt-5 md:text-[18px]">{job.type}&nbsp; ·&nbsp; {job.location}</p>
            <details className="group mt-6 border-t border-line pt-4 md:mt-8 md:pt-5">
              <summary className="flex cursor-pointer list-none items-center gap-2.5 text-[15px] font-medium hover:text-label md:text-[17px] [&::-webkit-details-marker]:hidden">About this job<ChevronDown className="h-5 w-5 text-gold transition-transform group-open:rotate-180" /></summary>
              <div className="space-y-5 pt-4 text-[15px] leading-[1.65] text-soft md:text-[16px]">
                {job.aboutRole.split(/\n+/).filter(Boolean).map((t) => <p key={t}>{t}</p>)}
                {([["Key responsibilities", job.responsibilities], ["Requirements", job.requirements]] as const).filter(([, items]) => items.length).map(([name, items]) => (
                  <div key={name}><h2 className="font-semibold text-ink">{name}</h2><ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-gold">{items.map((t) => <li key={t}>{t}</li>)}</ul></div>
                ))}
              </div>
            </details>
            {team && <Image src={team} alt="" sizes="484px" placeholder={team.blurDataURL ? "blur" : "empty"} className="mt-10 hidden aspect-[1.2] w-full rounded-[14px] object-cover xl:block" />}
            <p className="mt-auto hidden pt-10 text-[17px] font-semibold xl:block">Questions?<a href={`mailto:${contact.careersEmail}`} className="block text-[23px] font-medium hover:text-label">{contact.careersEmail}</a></p>
          </section>
          <section aria-label="Application form" className="px-6 pb-12 pt-9 md:px-12 md:pb-20 md:pt-14 xl:pl-20 xl:pr-[106px] xl:pt-[165px]">
            <ApplyForm jobs={jobs.map(({ id, title }) => ({ id, title }))} current={{ id: job.id, title: job.title }} />
          </section>
        </div>
      </main>
      </SiteFestival>
      <Footer />
    </>
  );
}
