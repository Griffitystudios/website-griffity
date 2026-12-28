import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Tile from "@/components/portfolio/tile";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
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

const Part = ({ title, text, items }: { title: string; text: string; items?: string[] }) => (
  <section className="wrap grid gap-3 pt-14 md:grid-cols-[200px_1fr] md:gap-10 md:pt-20 xl:grid-cols-[320px_1fr] xl:gap-20 xl:pt-[120px]">
    <h2 className="text-[30px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[34px] xl:text-[46px]">{title}</h2>
    <div>
      {ready(text) && <p className="text-[21px] font-light leading-[1.42] tracking-[-0.01em] md:text-[26px] xl:text-[36px]">{text}</p>}
      {items && <ul className="mt-6 md:mt-9">{items.map((i) => <li key={i} className="border-t border-line py-3.5 text-[20px] font-medium md:text-[23px] xl:py-5 xl:text-[29px]">{i}</li>)}</ul>}
    </div>
  </section>
);

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const at = projects.indexOf(p);
  const previous = projects[(at - 1 + projects.length) % projects.length];
  const next = projects[(at + 1) % projects.length];
  const facts = [
    ["CLIENT", p.client],
    ["SERVICES", p.services?.join(", ")],
    ["BUILT WITH", p.tech],
    ["YEAR", p.year],
  ].filter(([, value]) => ready(value)) as [string, string][];
  const navy = p.text === "navy";

  return (
    <>
      <Header icons={navy ? "navy" : "white"} logo={navy ? "navy" : "gold"} />
      <main className="overflow-x-clip">
        <header className={navy ? "text-navy" : "text-white"} style={{ backgroundColor: p.colour }}>
          {p.artwork ? (
            <div className="relative mx-auto flex max-w-[1440px] flex-col-reverse px-6 pb-7 pt-[92px] md:px-12 md:pb-11 md:pt-[110px] xl:min-h-[900px] xl:flex-row xl:items-center xl:px-[121px] xl:pb-0 xl:pt-0">
              <Title p={p} className="relative xl:w-[600px]" />
              <Image src={p.image} alt={`${p.name} artwork`} priority sizes="(min-width: 1280px) 780px, 100vw" className="mx-auto h-auto w-full max-w-[760px] mix-blend-multiply xl:absolute xl:right-[-16px] xl:top-[90px] xl:w-[780px] xl:max-w-none" />
            </div>
          ) : (
            <div className="relative mx-auto h-[84svh] min-h-[560px] max-h-[1000px] max-w-[1920px] overflow-hidden xl:h-[94svh]">
              <Image src={p.image} alt={p.name} fill priority sizes="100vw" placeholder="blur" className="object-cover" style={{ objectPosition: p.focus }} />
              <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: `linear-gradient(to top, ${p.colour} 15%, transparent)` }} />
              <Title p={p} className="absolute inset-x-6 bottom-7 md:inset-x-12 md:bottom-11 xl:inset-x-[max(121px,calc((100%-1198px)/2))] xl:bottom-16" />
            </div>
          )}
        </header>

        {ready(p.summary) && <p className="wrap pt-9 text-[17px] leading-[1.5] md:pt-14 md:text-[22px] xl:hidden">{p.summary}</p>}
        {facts.length > 0 && (
          <dl className="wrap grid grid-cols-2 gap-x-5 gap-y-5 pt-7 md:grid-cols-4 md:gap-8 md:pt-10 xl:pt-14">
            {facts.map(([k, v]) => <div key={k}><dt className="text-[14px] font-semibold text-label">{k}</dt><dd className="mt-1 text-[15px] font-medium leading-[1.5] md:text-[16px] xl:text-[19px]">{v}</dd></div>)}
          </dl>
        )}

        {ready(p.brief) && <Part title="The brief" text={p.brief} />}
        {p.artwork && (
          <div className="mt-14 grid grid-cols-2 md:mt-20 md:grid-cols-[2fr_1fr_1fr] xl:mt-[120px]" aria-hidden>
            {[["#8cc3df", "24% 30%", "210%", "max-md:col-span-2 max-md:h-[300px]"], ["#f4f1ea", "16% 88%", "400%", "max-md:h-[230px]"], ["#dba039", "88% 88%", "400%", "max-md:h-[230px]"]].map(([bg, pos, size, cls]) => (
              <div key={bg} className={`md:h-[48vw] md:max-h-[820px] ${cls}`} style={{ backgroundColor: bg, backgroundImage: `url(${p.image.src})`, backgroundPosition: pos, backgroundSize: `${size} auto`, backgroundBlendMode: "multiply" }} />
            ))}
          </div>
        )}
        {(ready(p.solution) || p.services) && <Part title="What we built" text={p.solution} items={p.services} />}
        {ready(p.result) && <Part title="The result" text={p.result} />}
        {p.article && <div className="wrap pt-10 md:grid md:grid-cols-[200px_1fr] md:gap-10 xl:grid-cols-[320px_1fr] xl:gap-20"><Link href={`/blogs/${p.article}`} className="btn-line md:col-start-2 md:w-fit">READ THE FULL STORY</Link></div>}
        {!isTest && !ready(p.brief) && <p className="wrap pt-14 text-[17px] text-soft md:text-[20px]">The full story of this project is coming soon.</p>}

        <nav aria-label="More projects" className="mx-auto mt-14 grid max-w-[1920px] md:mt-24 md:grid-cols-[34%_66%] xl:mt-[130px]">
          <Tile project={previous} label="PREVIOUS PROJECT" sizes="34vw" className="hidden h-[400px] md:block xl:h-[620px]" />
          <Tile project={next} label="NEXT PROJECT" size="big" sizes="66vw" className="h-[380px] md:h-[400px] xl:h-[620px]" />
        </nav>
        <div className="wrap flex flex-col justify-center gap-3.5 pt-8 md:flex-row md:pt-14">
          <Link href="/portfolio" className="btn-gold">EXPLORE WORKS</Link>
          <Link href="/" className="btn-line">BACK TO HOME</Link>
        </div>
        <Consultation />
      </main>
      <Footer />
    </>
  );
}

function Title({ p, className }: { p: NonNullable<ReturnType<typeof getProject>>; className: string }) {
  return (
    <div className={className}>
      <p className="text-[14px] font-semibold md:text-[18px]">[{p.type}]</p>
      <h1 className="mt-1.5 text-[60px] font-bold leading-[0.96] tracking-[-0.045em] md:mt-3 md:text-[94px] xl:text-[112px]">{p.lines[0]}<br />{p.lines[1]}</h1>
      {ready(p.summary) && <p className="mt-4 hidden max-w-[440px] text-[21px] leading-[1.5] xl:block">{p.summary}</p>}
    </div>
  );
}
