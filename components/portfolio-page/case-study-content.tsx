import Image from "next/image";

type ContentImage = {
    src?: string;
    alt?: string;
    caption?: string;
};

export type CaseStudyBlock = {
    _key: string;
    _type:
        | "heading"
        | "subheading"
        | "paragraph"
        | "bulletList"
        | "contentImage"
        | "imagePair"
        | "textImage"
        | "quote"
        | "gallery"
        | "posterGrid";
    text?: string;
    author?: string;
    width?: "full" | "half";
    imagePosition?: "left" | "right";
    image?: ContentImage;
    images?: ContentImage[];
    items?: { title: string; image?: ContentImage }[];
    label?: string; // bulletList optional label
    bullets?: string[]; // bulletList items
};

function ContentImageView({ image, className = "" }: { image?: ContentImage; className?: string }) {
    if (!image?.src) return null;

    return (
        <figure className={className}>
            <div className="relative aspect-[4/3] overflow-hidden bg-white/10">
                <Image src={image.src} alt={image.alt || ""} fill className="object-cover" sizes="(max-width: 768px) 100vw, 75vw" />
            </div>
            {image.caption && <figcaption className="mt-2 text-xs text-[#898F91]">{image.caption}</figcaption>}
        </figure>
    );
}

function PosterGridItem({ item }: { item: { title: string; image?: ContentImage } }) {
    if (!item.image?.src) return null;

    return (
        <figure>
            <div className="group relative aspect-[2/3] overflow-hidden bg-white/10">
                <Image src={item.image.src} alt={item.image.alt || item.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="(max-width: 640px) 100vw, 50vw" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-body via-body/70 to-transparent px-5 pb-5 pt-16">
                    <h3 className="text-lg font-semibold tracking-[0.08em] uppercase text-white">{item.title}</h3>
                </div>
            </div>
            {item.image.caption && <figcaption className="mt-2 text-xs text-[#898F91]">{item.image.caption}</figcaption>}
        </figure>
    );
}

export default function CaseStudyContent({ content }: { content?: CaseStudyBlock[] }) {
    if (!content?.length) return null;

    return (
        <section className="container mx-auto max-w-screen-xl px-4 pb-20 sm:px-6 lg:px-8">
            <div className="border-t border-white/10 pt-12 sm:pt-16">
                {content.map((block) => {
                    switch (block._type) {
                       case "heading":
    return <h2 key={block._key} className="mx-auto mb-6 max-w-5xl text-3xl font-bold leading-tight sm:text-4xl">{block.text}</h2>;
case "subheading":
    return <h3 key={block._key} className="mx-auto mb-4 max-w-5xl text-xl font-semibold leading-snug sm:text-2xl">{block.text}</h3>;
case "paragraph":
    return <p key={block._key} className="mx-auto mb-10 max-w-5xl whitespace-pre-line text-base leading-relaxed text-[#898F91] sm:text-lg">{block.text}</p>;
case "bulletList":
    return (
        <div key={block._key} className="mx-auto mb-10 max-w-5xl">
            {block.label && (
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#898F91]">{block.label}</p>
            )}
            <ul className="space-y-2 text-base leading-relaxed text-[#898F91] sm:text-lg">
                {block.bullets?.map((bullet, index) => (
                    <li key={`${block._key}-${index}`} className="flex gap-3">
                        <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{bullet}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
case "contentImage":
    return <ContentImageView key={block._key} image={block.image} className={`mx-auto mb-12 ${block.width === "half" ? "max-w-2xl" : "max-w-5xl"}`} />;
case "imagePair":
    return <div key={block._key} className="mx-auto mb-12 grid max-w-5xl gap-4 sm:grid-cols-2">{block.images?.map((image, index) => <ContentImageView key={`${block._key}-${index}`} image={image} />)}</div>;
case "textImage": {
    const image = <ContentImageView image={block.image} />;
    const textContent = (
        <div className="space-y-4">
            {block.text && (
                <p className="whitespace-pre-line text-base leading-relaxed text-[#898F91] sm:text-lg">{block.text}</p>
            )}
            {block.bullets && block.bullets.length > 0 && (
                <ul className="space-y-2 text-base leading-relaxed text-[#898F91] sm:text-lg">
                    {block.bullets.map((bullet, index) => (
                        <li key={`${block._key}-bullet-${index}`} className="flex gap-3">
                            <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            <span>{bullet}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
    return <div key={block._key} className="mx-auto mb-12 grid max-w-5xl items-center gap-8 md:grid-cols-2">{block.imagePosition === "left" ? <>{image}{textContent}</> : <>{textContent}{image}</>}</div>;
}
case "quote":
    return <blockquote key={block._key} className="mx-auto mb-12 max-w-5xl border-l-2 border-primary pl-6 text-2xl font-medium leading-relaxed sm:text-3xl"><p>"{block.text}"</p>{block.author && <footer className="mt-4 text-sm font-normal text-[#898F91]">— {block.author}</footer>}</blockquote>;
case "gallery":
    return <div key={block._key} className="mx-auto mb-12 grid max-w-5xl gap-4 sm:grid-cols-2">{block.images?.map((image, index) => <ContentImageView key={`${block._key}-${index}`} image={image} />)}</div>;
case "posterGrid":
    return <div key={block._key} className="mx-auto mb-12 grid max-w-5xl gap-5 sm:grid-cols-2">{block.items?.map((item, index) => <PosterGridItem key={`${block._key}-${index}`} item={item} />)}</div>;
                    }
                })}
            </div>
            
        </section>
    );
}