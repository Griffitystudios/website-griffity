type Props = { label: string; children: React.ReactNode; gold?: string; as?: "h1" | "h2"; className?: string; titleClass?: string };

/** The small [label] with a big two-tone title under it. */
export default function Heading({ label, children, gold, as: Tag = "h2", className = "", titleClass = "title" }: Props) {
  return (
    <div className={className}>
      <p className="eyebrow">[{label}]</p>
      <Tag className={`mt-1 md:mt-2 ${titleClass}`}>
        {children}{gold && <span className="text-gold">{gold}</span>}
      </Tag>
    </div>
  );
}
