import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Made from "@/components/portfolio/made";
import Numbers from "@/components/portfolio/numbers";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import { FestivalOver, SiteFestival, SiteHeader } from "@/components/festivals/site";
import { ArrowUpRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import { ready } from "@/content/site";
import { getProjects, movedTo, type Project } from "@/lib/content";

/** The project's own words. A short or missing summary is filled up with the brief, or with what we did. */
function about(p: Project) {
  const words = [p.summary, p.brief].filter((t) => ready(t)).join(" ").replace(/\s+/g, " ").trim();
  const made = p.services.length ? p.services : p.groups;
  const text = words.length >= 70 ? words : `${words ? `${words.replace(/[.!?]?$/, ".")} ` : ""}See ${p.name}, a ${p.type.toLowerCase().replace(/^(a|an) /, "")} project by Griffity Studios in Lalitpur, Nepal${made.length ? `: ${made.slice(0, 4).join(", ").toLowerCase()}` : ""}.`;
  return text.length <= 158 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getProjects()).find((x) => x.slug === slug);
  if (!p) return {};
  const title = `${p.name} | Portfolio | Griffity Studios`;
  const description = about(p);
  const url = `https://www.griffitystudios.com/portfolio/${slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article", images: [{ url: p.pics.share.src, width: p.pics.share.width, height: p.pics.share.height }] }, twitter: { card: "summary_large_image", title, description, images: [p.pics.share.src] } };
}

const h2 = "text-[30px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[38px] xl:text-[52px]";
const plain = "mt-3 text-[16px] leading-[1.72] md:mt-5 md:text-[18px] xl:text-[20px]";
const row = "wrap grid gap-9 md:grid-cols-[180px_1fr] md:gap-9 xl:grid-cols-[260px_1fr] xl:gap-20";

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const projects = await getProjects();
  const p = projects.find((x) => x.slug === slug);
  if (!p) {
    const now = movedTo("projects", slug);
    if (now) permanentRedirect(`/portfolio/${now}`);
    notFound();
  }
  const at = projects.indexOf(p);
  const previous = projects[(at - 1 + projects.length) % projects.length];
  const next = projects[(at + 1) % projects.length];
  const facts = [
    ["CLIENT", p.client],
    ["SERVICES", p.services.join("\n") || p.groups.join("\n")],
    ["BUILT WITH", p.tech],
    ["YEAR", p.year],
  ].filter(([, value]) => ready(value)) as [string, string][];
  const results = p.results.filter((r) => ready(r.value));
  const team = p.team.filter(({ name }) => ready(name));
  const long = Math.max(...p.lines.map((l) => l.length)) > 10;

  return (
    <div className="menu-grid">
      <SiteHeader />
      <SiteFestival>
      <main className="overflow-x-clip">
        {/* The project's own picture fills the first screen, softened by the page colour */}
        <header className="relative flex min-h-[min(100svh,880px)] flex-col justify-end overflow-hidden">
          <Image src={p.pics.top} alt="" fill priority sizes="100vw" placeholder={p.pics.top.blurDataURL ? "blur" : "empty"} className="backdrop object-cover" style={{ objectPosition: p.drawn ? "72% 50%" : p.focus }} />
          <div aria-hidden className={`absolute inset-0 ${p.artwork ? "bg-page/[.92]" : p.drawn ? "bg-gradient-to-b from-page/40 via-page/60 to-page" : "photo-veil"}`} />
          {/* A long title reaches over the drawing. It stays readable, and the logo steps back. */}
          {p.drawn && p.name.length > 26 && <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-page/80 via-page/45 via-55% to-transparent" />}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[32%] bg-gradient-to-t from-page to-transparent" />
          <FestivalOver />
          <div className="wrap relative pb-8 pt-[130px] md:pb-14 md:pt-[160px] xl:pb-[72px]">
            <p className="eyebrow arrive">[{p.type}]</p>
            <h1 className={`arrive mt-3 font-bold leading-[.98] tracking-[-0.04em] md:mt-5 ${long ? "text-[min(11.5vw,46px)] md:text-[80px]" : "text-[min(14.4vw,62px)] md:text-[104px]"} xl:text-[clamp(84px,min(8.4vw,15svh),120px)]`} style={{ "--d": "120ms" } as React.CSSProperties}>{p.lines[0] && <>{p.lines[0]}<br /></>}<span className="text-gold">{p.lines[1]}</span></h1>
            {ready(p.summary) && <p className="arrive mt-4 max-w-[440px] text-[16px] leading-[1.55] md:mt-6 md:text-[18px] xl:text-[19px]" style={{ "--d": "240ms" } as React.CSSProperties}>{p.summary}</p>}
          </div>
        </header>

        <section className={`${row} pt-11 md:pt-20 xl:pt-[120px]`}>
          <aside>
            <dl className="grid grid-cols-2 gap-5 md:sticky md:top-[120px] md:block md:space-y-5">
              {facts.map(([k, v]) => <div key={k} className={k === "CLIENT" || k === "SERVICES" ? "max-md:col-span-2" : ""}><dt className="text-[14px] font-semibold text-label">{k}</dt><dd className="mt-1 whitespace-pre-line text-[16px] font-medium leading-[1.55] xl:text-[17px]">{v}</dd></div>)}
              {ready(p.website) && (
                <div className="max-md:col-span-2"><dt className="sr-only">Website</dt><dd>
                  <a href={p.website.startsWith("http") ? p.website : undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[17px] font-medium text-label hover:text-gold xl:text-[18px]">Visit website <ArrowUpRight className="h-5 w-5" /></a>
                </dd></div>
              )}
            </dl>
          </aside>
          <div className="min-w-0">
            {ready(p.brief) ? <p className="text-[24px] font-light leading-[1.38] tracking-[-0.015em] md:text-[28px] xl:text-[42px]">{p.brief}</p> : <p className="text-[24px] font-light leading-[1.38] text-soft md:text-[28px] xl:text-[42px]">The full story of this project is coming soon.</p>}
            {(ready(p.solution) || p.services.length > 0) && (
              <>
                <h2 className={`${h2} mt-9 md:mt-14 xl:mt-16`}>What we built</h2>
                {ready(p.solution) && <p className={plain}>{p.solution}</p>}
                {p.services.length > 0 && <ul className="mt-5 md:mt-7">{p.services.map((s) => <li key={s} className="border-t border-line py-3 text-[18px] font-medium leading-[1.3] md:py-4 md:text-[21px] xl:py-[18px] xl:text-[26px]">{s}</li>)}</ul>}
              </>
            )}
            {p.article && <Link href={`/blogs/${p.article}`} className="btn-line mt-8 w-full md:w-fit">READ THE FULL STORY</Link>}
          </div>
        </section>

        {p.made.length > 0 && <Made name={p.short} parts={p.made} />}

        {/* The main picture in full (it can be turned off), then the others. Nothing is shown for pictures that are not there. */}
        {(p.mainBelow || p.pictures.length > 0) && <div className="wrap mt-12 grid grid-cols-2 gap-3 md:mt-20 md:gap-7 xl:mt-[120px] xl:gap-12">
          {p.mainBelow && <InView amount={0.15} className="col-span-2">
            <div className={`wipe relative aspect-[1.6] overflow-hidden rounded-[20px] xl:aspect-[1.9] ${p.artwork ? "bg-white" : "bg-card"}`}><Image src={p.pics.page} alt={p.name} fill sizes="(min-width: 1440px) 1308px, 100vw" placeholder={p.pics.page.blurDataURL ? "blur" : "empty"} className={p.artwork ? "object-contain p-[4%]" : "object-cover"} style={p.artwork ? undefined : { objectPosition: p.focus }} /></div>
          </InView>}
          {p.pictures.map((picture, i) => {
            const alone = p.pictures.length % 2 === 1 && i === p.pictures.length - 1;
            return <InView key={picture.src} amount={0.15} className={alone ? "col-span-2" : ""}><div className={`wipe relative overflow-hidden rounded-[20px] bg-card ${alone ? "aspect-[2]" : "aspect-[1.3]"}`} style={{ "--d": `${(i % 2) * 120}ms` } as React.CSSProperties}><Image src={picture} alt="" fill sizes="(min-width: 768px) 46vw, 50vw" placeholder={picture.blurDataURL ? "blur" : "empty"} className="object-cover" /></div></InView>;
          })}
        </div>}

        {(ready(p.result) || results.length > 0) && (
          <section className="pt-14 md:pt-20 xl:pt-[130px]">
            <div className={row}>
              <InView amount={0.3} className="min-w-0 md:col-start-2">
                <h2 className={h2}>The result</h2>
                {ready(p.result) && <p className={plain}>{p.result}</p>}
              </InView>
            </div>
            {results.length > 0 && <div className="wrap mt-10 md:mt-14 xl:mt-20"><Numbers list={results} /></div>}
          </section>
        )}
        {ready(p.quote) && (
          <figure className="wrap pt-14 md:pt-20 xl:pt-[120px]">
            <blockquote className="text-[34px] font-bold leading-[1.06] tracking-[-0.03em] text-gold md:text-[50px] xl:text-[80px]">“{p.quote}”</blockquote>
            <figcaption className="mt-5 text-[16px] font-medium md:mt-8 xl:text-[20px]">{p.quoteName}</figcaption>
          </figure>
        )}
        {team.length > 0 && (
          <div className="wrap pt-12 md:pt-[90px]">
            <dl className="grid gap-4 border-t border-line pt-6 md:grid-cols-3 md:gap-9">
              {team.map(({ role, name }, i) => <div key={i} className="max-md:grid max-md:grid-cols-2 max-md:items-baseline"><dt className="text-[14px] font-semibold text-label">{role}</dt><dd className="text-[17px] font-medium md:mt-1 xl:text-[18px]">{name}</dd></div>)}
            </dl>
          </div>
        )}

        <nav aria-label="More projects" className="mt-14 border-y border-line md:mt-24 xl:mt-[130px]">
          <div className="md:wrap grid md:grid-cols-2">
            {([["PREVIOUS PROJECT", previous], ["NEXT PROJECT", next]] as const).map(([label, other], i) => (
              <Link key={label} href={`/portfolio/${other.slug}`} className={`group block px-6 py-7 md:py-11 xl:py-16 ${i ? "border-t border-line md:border-l md:border-t-0 md:pl-9 md:pr-0 xl:pl-16" : "md:pl-0 md:pr-9 xl:pr-16"}`}>
                <p className="text-[13px] font-semibold text-label md:text-[16px]">{label}</p>
                <p className="mt-1.5 text-[29px] font-bold leading-[1.04] tracking-[-0.035em] transition-colors group-hover:text-gold md:mt-3 md:text-[38px] xl:text-[62px]">{other.name}</p>
              </Link>
            ))}
          </div>
        </nav>
        <div className="wrap flex flex-col justify-center gap-3.5 pt-8 md:flex-row md:pt-[60px]">
          <Link href="/portfolio" className="btn-gold">EXPLORE WORKS</Link>
          <Link href="/" className="btn-line">BACK TO HOME</Link>
        </div>
        <Consultation />
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
}
