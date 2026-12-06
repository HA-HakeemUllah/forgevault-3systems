import Link from 'next/link';
import { fmt } from '@forgevault/core/money';
import Cover from '@forgevault/core/ui/Cover';
import { Stars } from '@forgevault/core/ui/kit';

export default function ProductCard({ p }) {
  return (
    <Link href={`/product/${p.slug}`} className="card card-lift group flex flex-col gap-3.5 !p-2.5">
      <Cover seed={p.title} className="h-40" rounded="rounded-[0.95rem]">
        <span className="absolute right-2.5 top-2.5 rounded-full bg-white px-3 py-1 font-display text-sm font-bold text-ink shadow-md">{fmt(p.priceCents)}</span>
        {p.category && <span className="absolute bottom-2.5 right-2.5 rounded-full bg-ink/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">{p.category.name}</span>}
      </Cover>
      <div className="flex flex-1 flex-col gap-1.5 px-1.5 pb-1.5">
        <h3 className="line-clamp-2 font-display text-[1.02rem] font-semibold leading-snug text-ink group-hover:text-brand-700">{p.title}</h3>
        <p className="line-clamp-2 text-[0.8rem] leading-relaxed text-mist-600">{p.summary}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-mist-500">
          <span className="truncate font-semibold text-mist-700">{p.seller?.studioName}</span>
          <span className="flex shrink-0 items-center gap-3"><Stars value={p.ratingAvg} count={p.ratingCount} /></span>
        </div>
      </div>
    </Link>
  );
}
