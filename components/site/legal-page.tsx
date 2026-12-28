import type { Section } from "@/content/legal";
import { updated } from "@/content/legal";
import { ready } from "@/content/site";
import Footer from "./footer";
import Header from "./header";
import { ChevronDown } from "./icons";

const id = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");

function linked(text: string) {
  return text.split(/([\w.]+@[\w.]+\w|tools\.google\.com\/[\w/]+)/).map((part, i) =>
    i % 2 ? <a key={i} href={part.includes("@") ? `mailto:${part}` : `https://${part}`} className="underline underline-offset-4 hover:text-label">{part}</a> : part
  );
}

export default function LegalPage({ first, gold, sections }: { first: string; gold: string; sections: Section[] }) {
  const links = (
    <ul className="space-y-3 text-[16px] leading-[1.4] text-soft">
      {sections.map((s) => <li key={s.title}><a href={`#${id(s.title)}`} className="hover:text-label">{s.title}</a></li>)}
    </ul>
  );
  return (
    <>
      <Header />
      <main className="wrap pb-16 pt-[112px] md:pb-[120px] md:pt-[164px] xl:pt-[190px]">
        <p className="eyebrow">[LEGAL]</p>
        <h1 className="mt-2 text-[52px] font-bold leading-[1.02] tracking-[-0.03em] md:text-[84px] xl:text-[110px]">{first}<br /><span className="text-gold">{gold}</span></h1>
        {ready(updated) && <p className="mt-4 text-[15px] text-soft md:text-[18px]">Last updated: {updated}</p>}
        <div className="mt-9 grid gap-9 md:mt-16 md:gap-12 xl:mt-20 xl:grid-cols-[320px_1fr] xl:gap-[90px]">
          <nav aria-label="On this page">
            <div className="hidden xl:sticky xl:top-[120px] xl:block"><p className="mb-4 text-[14px] font-semibold text-label">ON THIS PAGE</p>{links}</div>
            <details className="group rounded-2xl border border-line px-5 py-4 xl:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-semibold text-label [&::-webkit-details-marker]:hidden">ON THIS PAGE <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" /></summary>
              <div className="pt-4">{links}</div>
            </details>
          </nav>
          <div className="space-y-9 text-[16px] leading-[1.65] md:space-y-[52px] md:text-[18px] xl:text-[19px]">
            {sections.map((s, i) => (
              <section key={s.title} id={id(s.title)}>
                <p className="text-[14px] font-semibold text-label">SECTION {String(i + 1).padStart(2, "0")}</p>
                <h2 className="mb-3 mt-2 text-[25px] font-semibold leading-[1.2] tracking-[-0.01em] md:text-[30px] xl:text-[34px]">{s.title}</h2>
                {s.blocks.map((b, k) =>
                  b.heading ? <h3 key={k} className="mt-5 text-[1.15em] font-medium">{b.heading}</h3>
                  : b.list ? <ul key={k} className={`mt-3 space-y-2.5 ${/^contact/i.test(s.title) ? "" : "list-disc pl-5 marker:text-gold"}`}>{b.list.map((x) => <li key={x}>{linked(x)}</li>)}</ul>
                  : <p key={k} className="mt-3">{linked(b.text!)}</p>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
