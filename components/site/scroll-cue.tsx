/** SCROLL TO EXPLORE, or a wish while a festival is on, with a gold light that keeps running down the line. */
export default function ScrollCue({ href, wish, className = "" }: { href: string; wish?: string; className?: string }) {
  return (
    <a href={href} className={`group flex flex-col items-center gap-3 whitespace-nowrap text-[14px] md:text-[17px] ${className}`}>
      {wish ? <span className="text-[18px] font-semibold leading-[21px] md:text-[22px] md:leading-[25.5px]">{wish}<span className="sr-only">. Scroll to explore</span></span> : <span className="cue-text">SCROLL TO EXPLORE</span>}
      <span aria-hidden className="relative h-12 w-px overflow-hidden md:h-16"><span className="cue-light absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent to-gold" /></span>
    </a>
  );
}
