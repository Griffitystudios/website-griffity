import Link from "next/link";
import Cover from "@/components/site/cover";
import Heading from "@/components/site/heading";
import { ArrowUpRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import { getArticles, getHome } from "@/lib/content";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export default async function Insights() {
  const [lead, second] = await getArticles();
  const { white, gold, text } = (await getHome()).insights;
  if (!lead) return null;
  return (
    <section id="insights" className="wrap pt-28 md:pt-40 xl:pt-[210px]">
      <InView amount={0.5} className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <Heading label="06-INSIGHTS" gold={gold} className="rise">{white} </Heading>
        <p className="rise text-[16px] leading-[1.55] text-soft md:max-w-[330px] md:text-[19px]" style={delay(150)}>{text}</p>
      </InView>
      <InView amount={0.2} className="mt-8 grid gap-7 md:mt-12 md:grid-cols-2 md:gap-x-7 xl:gap-x-10">
        <Link href={`/blogs/${lead.slug}`} className="group">
          <Cover article={lead} sizes="(min-width: 768px) 50vw, 100vw" className="wipe aspect-[2/1] rounded-[20px] md:aspect-[3/2]" />
          <div className="rise" style={delay(450)}>
          <p className="mt-5 text-[13px] font-medium text-label md:text-[15px]">{lead.topic.toUpperCase()}</p>
          <h3 className="mt-1 text-[25px] font-semibold leading-[1.2] tracking-[-0.02em] group-hover:text-label md:text-[27px] xl:text-[36px]">{lead.title}</h3>
          </div>
        </Link>
        <div className="flex flex-col" style={delay(220)}>
          {second && (
            <Link href={`/blogs/${second.slug}`} className="group flex items-center gap-4 md:block">
              <Cover article={second} sizes="(min-width: 768px) 50vw, 120px" className="wipe h-[76px] w-[140px] shrink-0 rounded-[14px] md:h-auto md:w-full md:rounded-[20px] md:aspect-[3/2]" />
              <div className="rise" style={delay(670)}>
                <p className="text-[12px] font-medium text-label md:mt-5 md:text-[15px]">{second.topic.toUpperCase()}</p>
                <h3 className="mt-1 text-[17px] font-semibold leading-[1.25] tracking-[-0.01em] group-hover:text-label md:text-[27px] md:leading-[1.2] xl:text-[36px]">{second.title}</h3>
              </div>
            </Link>
          )}
          <div className="mt-auto pt-9 md:pt-14">
            <Link href="/blogs" className="rise line-in flex items-center justify-between pt-5 text-[16px] font-medium hover:text-label md:text-[19px]" style={delay(800)}>READ ALL INSIGHTS <ArrowUpRight className="h-6 w-6 text-gold" /></Link>
          </div>
        </div>
      </InView>
    </section>
  );
}
