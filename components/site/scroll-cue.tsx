/** SCROLL TO EXPLORE, with a gold light that keeps running down the line. */
export default function ScrollCue({ href, className = "" }: { href: string; className?: string }) {
  return (
    <a href={href} className={`group flex flex-col items-center gap-3 whitespace-nowrap text-[14px] md:text-[17px] ${className}`}>
      <span className="cue-text">SCROLL TO EXPLORE</span>
      <span aria-hidden className="relative h-12 w-px overflow-hidden md:h-16"><span className="absolute inset-0 bg-current opacity-25" /><span className="cue-light absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent to-gold" /></span>
    </a>
  );
}
