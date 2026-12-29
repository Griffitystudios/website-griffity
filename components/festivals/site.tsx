import Header from "@/components/site/header";
import { festivalNow, festivalOf } from "@/lib/festivals/show";
import FestivalIcon from "./icon";
import { FestivalBack, FestivalStrings, FestivalTop } from "./sky";

// The festival on every page of the website except the homepage, which has its own larger version.

const current = () => {
  const now = festivalNow();
  return now && festivalOf(now.key, now.name);
};

/** The normal header, with flags or lights under the bar that slides in */
export function SiteHeader(props: Omit<React.ComponentProps<typeof Header>, "hanging">) {
  const festival = current();
  return <Header {...props} hanging={festival && <FestivalStrings festival={festival} />} />;
}

/** Goes around <main>. `calm` is for pages with a lot to read or fill in, `photo` for a page that starts with a photo and has its own FestivalOver on it. */
export function SiteFestival({ calm, photo, children }: { calm?: boolean; photo?: boolean; children: React.ReactNode }) {
  const festival = current();
  if (!festival) return children;
  return (
    <div className="relative">
      <FestivalBack festival={festival} calm={calm} />
      <div className="relative">
        {children}
        <FestivalIcon icon={festival.end} className="relative mx-auto w-[240px] md:w-[300px]" />
      </div>
      {!photo && <div className="pointer-events-none absolute inset-x-0 top-0 z-10"><FestivalStrings festival={festival} /></div>}
    </div>
  );
}

/** In front of a picture that fills the first screen, behind its words. `dark` keeps the night colours, for photos that are always dark. */
export function FestivalOver({ dark }: { dark?: boolean }) {
  const festival = current();
  return festival && <FestivalTop festival={festival} dark={dark} />;
}
