import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
import { ArrowUpRight } from "@/components/site/icons";
import { Count, InView } from "@/components/site/in-view";
import { getProject, projects } from "@/content/projects";
import { isTest, ready } from "@/content/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  const title = `${p.name} | Portfolio | Griffity Studios`;
  const description = p.summary.startsWith("[") ? `${p.name}: ${p.type.toLowerCase()} by Griffity Studios, Nepal.` : p.summary;
  const url = `https://www.griffitystudios.com/portfolio/${slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article", images: [p.image.src] } };
}

const h2 = "text-[30px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[38px] xl:text-[52px]";
const plain = "mt-3 text-[16px] leading-[1.72] md:mt-5 md:text-[18px] xl:text-[20px]";
const row = "wrap grid gap-9 md:grid-cols-[180px_1fr] md:gap-9 xl:grid-cols-[260px_1fr] xl:gap-20";

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const at = projects.indexOf(p);
  const previous = projects[(at - 1 + projects.length) % projects.length];
  const next = projects[(at + 1) % projects.length];
  const facts = [
    ["CLIENT", p.client],
    ["SERVICES", p.services?.join("\n") ?? p.group],
    ["BUILT WITH", p.tech],
    ["YEAR", p.year],
  ].filter(([, value]) => ready(value)) as [string, string][];
  const results = (p.results ?? []).filter((r) => ready(r.value));
  const team = (p.team ?? []).filter(([, name]) => ready(name));
  const long = Math.max(...p.lines.map((l) => l.length)) > 10;

  return (
    <>
      <Header icons={p.artwork ? "navy" : "white"} />
      <main className="overflow-x-clip">
        <header className="relative mx-auto max-w-[1920px] md:grid md:min-h-[720px] md:grid-cols-[1fr_44.5%] xl:min-h-[min(880px,96svh)]">
          <div className={`relative h-[430px] overflow-hidden md:order-2 md:h-auto ${p.artwork ? "bg-white" : "bg-card"}`}>
            {p.artwork ? (
              <Image src={p.image} alt={`${p.name} artwork`} priority sizes="(min-width: 768px) 40vw, 300px" className="absolute bottom-5 left-1/2 h-auto w-[300px] -translate-x-1/2 md:bottom-auto md:top-[calc(50%+40px)] md:w-[88%] md:max-w-[680px] md:-translate-y-1/2" />
            ) : (
              <>
                <Image src={p.image} alt={p.name} fill priority placeholder="blur" sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" style={{ objectPosition: p.focus }} />
                <div className="absolute inset-x-0 top-0 h-[170px] bg-gradient-to-b from-[#04121acc] to-transparent" />
              </>
            )}
          </div>
          <div className="flex flex-col justify-end px-6 pt-11 md:px-12 md:pb-12 md:pr-5 xl:pb-[72px] xl:pl-[max(121px,calc((min(100vw,1920px)-1198px)/2))]">
            <p className="eyebrow">[{p.type}]</p>
            <h1 className={`mt-2 font-bold leading-[1] tracking-[-0.04em] md:mt-5 ${long ? "text-[min(11.5vw,46px)] md:text-[46px] xl:text-[clamp(64px,5.4vw,92px)]" : "text-[min(14.4vw,62px)] md:text-[61px] xl:text-[clamp(92px,7.3vw,108px)]"}`}>{p.lines[0]}<br /><span className="text-gold">{p.lines[1]}</span></h1>
            {ready(p.summary) && <p className="mt-4 max-w-[440px] text-[16px] leading-[1.55] md:mt-6 xl:text-[19px]">{p.summary}</p>}
          </div>
        </header>

        <section className={`${row} pt-11 md:pt-20 xl:pt-[120px]`}>
          <aside>
            <dl className="grid grid-cols-2 gap-5 md:sticky md:top-[120px] md:block md:space-y-5">
              {facts.map(([k, v]) => <div key={k} className={k === "CLIENT" || k === "SERVICES" ? "max-md:col-span-2" : ""}><dt className="text-[14px] font-semibold text-label">{k}</dt><dd className="mt-1 whitespace-pre-line text-[16px] font-medium leading-[1.55] xl:text-[17px]">{v}</dd></div>)}
              {ready(p.website) && (
                <div className="max-md:col-span-2"><dt className="sr-only">Website</dt><dd>
                  <a href={p.website!.startsWith("http") ? p.website : undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[17px] font-medium text-label hover:text-gold xl:text-[18px]">Visit website <ArrowUpRight className="h-5 w-5" /></a>
                </dd></div>
              )}
            </dl>
          </aside>
          <div className="min-w-0">
            {ready(p.brief) ? <p className="text-[24px] font-light leading-[1.38] tracking-[-0.015em] md:text-[28px] xl:text-[42px]">{p.brief}</p> : <p className="text-[24px] font-light leading-[1.38] text-soft md:text-[28px] xl:text-[42px]">The full story of this project is coming soon.</p>}
            {(ready(p.solution) || p.services) && (
              <>
                <h2 className={`${h2} mt-9 md:mt-14 xl:mt-16`}>What we built</h2>
                {ready(p.solution) && <p className={plain}>{p.solution}</p>}
                {p.services && <ul className="mt-5 md:mt-7">{p.services.map((s) => <li key={s} className="border-t border-line py-3 text-[18px] font-medium leading-[1.3] md:py-4 md:text-[21px] xl:py-[18px] xl:text-[26px]">{s}</li>)}</ul>}
              </>
            )}
            {p.article && <Link href={`/blogs/${p.article}`} className="btn-line mt-8 w-full md:w-fit">READ THE FULL STORY</Link>}
          </div>
        </section>

        <div className="mx-auto mt-12 max-w-[1920px] md:mt-20 xl:mt-[120px]">
          {p.artwork && <div className="relative h-[62vw] bg-white md:h-[44.5vw] md:max-h-[860px]"><Image src={p.image} alt="" fill sizes="100vw" className="object-cover" /></div>}
          {(p.pictures || isTest) && (
            <div className="grid grid-cols-2 gap-px bg-line">
              {p.pictures
                ? p.pictures.map((picture, i) => <div key={picture.src} className={`relative h-[59vw] bg-card md:h-[32vw] md:max-h-[620px] ${p.pictures!.length % 2 && i === p.pictures!.length - 1 ? "col-span-2" : ""}`}><Image src={picture} alt="" fill sizes="50vw" placeholder="blur" className="object-cover" /></div>)
                : [1, 2].map((n) => <div key={n} className="flex h-[59vw] items-center justify-center bg-card text-[14px] text-soft md:h-[32vw] md:max-h-[620px] md:text-[16px]">[Project picture]</div>)}
            </div>
          )}
        </div>

        {(ready(p.result) || results.length > 0) && (
          <section className={`${row} pt-14 md:pt-20 xl:pt-[130px]`}>
            <InView amount={0.3} className="min-w-0 md:col-start-2">
              <h2 className={h2}>The result</h2>
              {ready(p.result) && <p className={plain}>{p.result}</p>}
              {results.length > 0 && (
                <ul className="mt-6 grid md:mt-10 md:grid-cols-3 md:gap-5 xl:gap-8">
                  {results.map((r) => <li key={r.label} className="border-t border-line py-4 md:pb-0"><p className="text-[44px] font-light leading-[1.15] tracking-[-0.02em] text-gold md:text-[46px] xl:text-[72px]"><Count value={r.value} /></p><p className="text-[16px] text-soft xl:text-[17px]">{r.label}</p></li>)}
                </ul>
              )}
            </InView>
          </section>
        )}
        {p.quote && ready(p.quote.text) && (
          <figure className="wrap pt-14 md:pt-20 xl:pt-[120px]">
            <blockquote className="text-[34px] font-bold leading-[1.06] tracking-[-0.03em] text-gold md:text-[50px] xl:text-[80px]">“{p.quote.text}”</blockquote>
            <figcaption className="mt-5 text-[16px] font-medium md:mt-8 xl:text-[20px]">{p.quote.name}</figcaption>
          </figure>
        )}
        {team.length > 0 && (
          <div className="wrap pt-12 md:pt-[90px]">
            <dl className="grid gap-4 border-t border-line pt-6 md:grid-cols-3 md:gap-9">
              {team.map(([role, name]) => <div key={role} className="max-md:grid max-md:grid-cols-2 max-md:items-baseline"><dt className="text-[14px] font-semibold text-label">{role}</dt><dd className="text-[17px] font-medium md:mt-1 xl:text-[18px]">{name}</dd></div>)}
            </dl>
          </div>
        )}

        <nav aria-label="More projects" className="mt-14 border-y border-line md:mt-24 xl:mt-[130px]">
          <div className="mx-auto grid max-w-[1440px] md:grid-cols-2">
            {([["PREVIOUS PROJECT", previous], ["NEXT PROJECT", next]] as const).map(([label, other], i) => (
              <Link key={label} href={`/portfolio/${other.slug}`} className={`group block px-6 py-7 md:px-9 md:py-11 xl:p-16 ${i ? "border-t border-line md:border-l md:border-t-0" : ""}`}>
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
      <Footer />
    </>
  );
}
