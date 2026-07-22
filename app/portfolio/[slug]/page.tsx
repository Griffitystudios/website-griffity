import Footer from "@/components/footer";
import CaseStudyContent, { type CaseStudyBlock } from "@/components/portfolio-page/case-study-content";
import PortfolioConsultationSection from "@/components/portfolio-page/consultation-section";
import { PROJECT_BY_SLUG_QUERY, PROJECTS_LIST_QUERY } from "@/sanity/lib/queries";
import { sanityFetch } from "@/sanity/lib/live";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/nav/Nav";
import { navConfig } from "@/config/nav";

type ProjectDetailPageProps = {
  params: Promise<{ slug: string }>;
};

type Technology = {
  title: string;
  logoUrl?: string;
};

type Project = {
  title: string;
  category?: string;
  intro?: string;
  client?: string;
  services?: string[];
  compatibility?: string;
  codebase?: Technology[];
  database?: Technology[];
  year?: string;
  thumbnail?: string;
  content?: CaseStudyBlock[];
};

type WorkLink = {
  slug: string;
  title: string;
};

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const { data } = await sanityFetch({
    query: PROJECT_BY_SLUG_QUERY,
    params: { slug },
  });
  const { data: works } = await sanityFetch({ query: PROJECTS_LIST_QUERY });
  const project = data as Project | null;
  const orderedWorks = works as WorkLink[];

  if (!project) notFound();

  const currentIndex = orderedWorks.findIndex((work) => work.slug === slug);
  const previousWork = currentIndex > 0 ? orderedWorks[currentIndex - 1] : undefined;
  const nextWork = currentIndex >= 0 ? orderedWorks[currentIndex + 1] : undefined;

  return (
    <div className="min-h-screen bg-body text-white">
      <Nav {...navConfig} />

      {/* Hero / Header */}
      <header className="relative overflow-hidden">
        {project.thumbnail && (
          <div className="absolute inset-0">
            <Image
              src={project.thumbnail}
              alt=""
              fill
              priority
              className="object-cover opacity-[0.12]"
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-body/60 to-body" />

        <div className="relative container mx-auto max-w-screen-xl px-4 pt-28 pb-16 sm:px-6 sm:pt-36 sm:pb-20 lg:px-8">
          <div className="mt-10 max-w-3xl">
            {project.category && (
              <div className="flex items-center gap-3 mb-4">
                <span className="w-12 h-px bg-primary" />
                <span
                  className="text-primary text-lg
                 lg:text-xl font-semibold tracking-[0.2em] uppercase"
                >
                  [{project.category}]
                </span>
              </div>
            )}

            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
              {project.title}
            </h1>

            {project.intro && (
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
                {project.intro}
              </p>
            )}
          </div>

          {/* Meta row: Client / Services / Year */}
          <dl className="mt-14 grid gap-8 sm:grid-cols-3">
            {project.client && (
              <div>
                <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                  Client
                </dt>
                <dd className="mt-2 text-sm sm:text-base">{project.client}</dd>
              </div>
            )}
            {project.services && project.services.length > 0 && (
              <div>
                <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                  Services
                </dt>
                <dd className="mt-2 space-y-1 text-sm sm:text-base">
                  {project.services.map((service) => (
                    <p key={service}>• {service}</p>
                  ))}
                </dd>
              </div>
            )}
            {project.year && (
              <div>
                <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                  Year
                </dt>
                <dd className="mt-2 text-sm sm:text-base">{project.year}</dd>
              </div>
            )}
          </dl>

          {/* Optional rows: Compatibility / Code base / Database */}
          {(project.compatibility ||
            (project.codebase && project.codebase.length > 0) ||
            (project.database && project.database.length > 0)) && (
            <div className="mt-10 grid gap-8 pt-8 sm:grid-cols-3">
              {project.compatibility && (
                <div>
                  <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                    Compatibility
                  </dt>
                  <dd className="mt-2 text-sm sm:text-base text-muted">
                    {project.compatibility}
                  </dd>
                </div>
              )}
              {project.codebase && project.codebase.length > 0 && (
                <div>
                  <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                    Code Base
                  </dt>
                  <dd className="mt-1 flex items-center gap-2">
                    {project.codebase.map((tech) => (
                      <span
                        key={tech.title}
                        title={tech.title}
                        className="flex h-8 w-8 items-center justify-center rounded-full"
                      >
                        {tech.logoUrl ? (
                          <Image
                            src={tech.logoUrl}
                            alt={tech.title}
                            width={28}
                            height={28}
                          />
                        ) : (
                          <span className="text-[10px]">
                            {tech.title.charAt(0)}
                          </span>
                        )}
                      </span>
                    ))}
                  </dd>
                </div>
              )}

              {project.database && project.database.length > 0 && (
                <div>
                  <dt className="text-primary text-xs font-semibold tracking-[0.12em] uppercase">
                    Database
                  </dt>
                  <dd className="mt-1 flex items-center gap-2 ">
                    {project.database.map((tech) => (
                      <span
                        key={tech.title}
                        title={tech.title}
                        className="flex h-8 w-8 items-center justify-center rounded-full"
                      >
                        {tech.logoUrl ? (
                          <Image
                            src={tech.logoUrl}
                            alt={tech.title}
                            width={28}
                            height={28}
                          />
                        ) : (
                          <span className="text-[10px]">
                            {tech.title.charAt(0)}
                          </span>
                        )}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <CaseStudyContent content={project.content} />

      <nav aria-label="Case study navigation" className="container mx-auto max-w-screen-xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="border-t border-white/10 pt-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-white/10">
            <div className="sm:pr-8">
              {previousWork ? (
                <Link href={`/portfolio/${previousWork.slug}`} className="group block">
                  <span className="mb-2 block text-[11px] font-semibold tracking-[0.15em] text-primary uppercase">Previous Work</span>
                  <span className="block text-2xl font-bold leading-tight text-white transition-colors group-hover:text-primary lg:text-3xl">{previousWork.title}</span>
                </Link>
              ) : (
                <span className="text-[11px] font-semibold tracking-[0.15em] text-muted/50 uppercase">No Previous Work</span>
              )}
            </div>

            <div className="sm:pl-8 sm:text-right">
              {nextWork ? (
                <Link href={`/portfolio/${nextWork.slug}`} className="group block">
                  <span className="mb-2 block text-[11px] font-semibold tracking-[0.15em] text-primary uppercase">Next Work</span>
                  <span className="block text-2xl font-bold leading-tight text-white transition-colors group-hover:text-primary lg:text-3xl">{nextWork.title}</span>
                </Link>
              ) : (
                <span className="text-[11px] font-semibold tracking-[0.15em] text-muted/50 uppercase">No Next Work</span>
              )}
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-6">
            <Link href="/portfolio" className="inline-flex items-center justify-center rounded-xl px-6 py-4 text-sm font-bold tracking-[0.12em] text-white uppercase bg-primary/30 backdrop-blur-md border border-primary/35 shadow-[0_4px_24px_rgba(0,0,0,0.25)] hover:bg-primary/20 active:bg-primary/25 transition-colors duration-200">
              Explore Works
            </Link>
            <Link href="/" className="text-sm font-semibold tracking-wide text-muted uppercase transition-colors hover:text-white">
              Back to Home
            </Link>
          </div>
        </div>
      </nav>

      <PortfolioConsultationSection />
      <Footer />
    </div>
  );
}
