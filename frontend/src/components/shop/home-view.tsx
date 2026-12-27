import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Store,
} from 'lucide-react';
import { whatsappLink } from '@/lib/format';
import type { PublicProduct, Shop } from '@/lib/types';
import { ShopProductCard } from '@/components/shop/product-card';
import { EmptyState } from '@/components/ui';

export function HomeView({ shop, products }: { shop: Shop | null; products: PublicProduct[] }) {
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const newArrivals = products.slice(0, 8);
  const all = products.slice(0, 60);

  const categories = (() => {
    const map = new Map<string, { name: string; count: number; image: string | null }>();
    for (const p of all) {
      if (!p.category?.trim()) continue;
      const entry = map.get(p.category) ?? { name: p.category, count: 0, image: p.images[0]?.url ?? null };
      entry.count += 1;
      if (!entry.image) entry.image = p.images[0]?.url ?? null;
      map.set(p.category, entry);
    }
    return Array.from(map.values()).slice(0, 6);
  })();

  // Photos come from real sarees in the shop. Nothing is bundled with the site.
  const heroImage = featured[0]?.images[0]?.url ?? newArrivals[0]?.images[0]?.url ?? all[0]?.images[0]?.url ?? null;
  const visitImage = (all.find((p) => p.images[0]?.url && p.images[0].url !== heroImage) ?? all[0])?.images[0]?.url ?? null;

  const shopName = shop?.shopName || 'SareeFlow';
  const waNumber = shop?.whatsappNumber || '';
  const waHeroLink = whatsappLink(
    waNumber,
    `Namaste ${shopName}! I would like to know more about your saree collection.`,
  );

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-brand-50">
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="relative mx-auto grid grid-cols-1 max-w-7xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
              <Sparkles size={14} /> Handpicked Indian sarees
            </span>
            <h1 className="mt-5 font-display text-[38px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              Timeless sarees,
              <br />
              <span className="italic text-brand-600">woven for every moment.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-slate-600 lg:mx-0">
              {shop?.tagline && <span className="font-medium text-ink">{shop.tagline}. </span>}
              {shopName} brings you timeless sarees, woven for every moment. Browse the collection, add your
              favourites to the enquiry cart, and message us on WhatsApp for price and availability. We confirm
              everything personally.
            </p>
            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
              <Link href="/catalogue" className="btn-primary btn-lg">
                Explore the saree collection <ArrowRight size={18} />
              </Link>
              {waNumber ? (
                <a href={waHeroLink} target="_blank" rel="noopener noreferrer" className="btn-whatsapp btn-lg">
                  <MessageCircle size={18} /> Enquire on WhatsApp
                </a>
              ) : (
                <Link href="/contact" className="btn-secondary btn-lg">
                  Contact the shop
                </Link>
              )}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck size={15} className="text-brand-500" /> Real photos of our stock
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store size={15} className="text-brand-500" /> Visit us in store
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart size={15} className="text-brand-500" /> No online payment needed
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative overflow-hidden rounded-[2rem] bg-brand-100 shadow-lift ring-1 ring-white/70">
              {heroImage ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={heroImage} alt={`Saree from ${shopName}`} className="aspect-[4/5] w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/35 via-transparent to-transparent" />
                </>
              ) : (
                <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-brand-200 via-brand-100 to-brand-50 p-8 text-center">
                  <span className="font-display text-2xl font-semibold text-brand-800">{shopName}</span>
                  <span className="text-sm leading-relaxed text-brand-700/80">
                    Our saree collection is being added. Please visit again soon.
                  </span>
                </div>
              )}
            </div>
            {all.length > 0 && (
              <>
                <Link
                  href="/catalogue"
                  className="group absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur transition active:scale-[0.98] sm:bottom-5 sm:left-4 sm:right-auto sm:px-4 sm:py-3"
                >
                  <span>
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-brand-400">In our collection</span>
                    <span className="mt-0.5 block font-display text-xl font-semibold text-ink sm:text-2xl">
                      {all.length} design{all.length === 1 ? '' : 's'}
                    </span>
                    <span className="block text-[11px] text-slate-500">Tap to see all sarees</span>
                  </span>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-700 text-white transition group-hover:bg-brand-800">
                    <ArrowRight size={17} />
                  </span>
                </Link>
                <div className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-brand-800 shadow-sm backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available to order today
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-brand-100 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Heart, title: 'Handpicked designs', text: 'Every saree is chosen by our family for quality and drape.' },
            { icon: Camera, title: 'Real photos', text: 'Photos show the actual sarees available in our shop.' },
            { icon: MessageCircle, title: 'Easy WhatsApp enquiry', text: 'Send your list. We confirm availability and price.' },
            { icon: Store, title: 'Family-run boutique', text: 'Visit us in store or call us for personal help.' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <item.icon size={19} />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How to order */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="rounded-3xl border border-brand-100 bg-brand-50/60 px-5 py-7 sm:px-8">
          <p className="section-label text-center sm:text-left">Easy to order</p>
          <h2 className="mt-2 text-center font-display text-2xl font-semibold text-ink sm:text-left sm:text-3xl">
            Three simple steps
          </h2>
          <ol className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4">
            {[
              { n: '1', title: 'Pick your sarees', text: 'Open the collection and tap a saree to see its photos, colours and price.' },
              { n: '2', title: 'Add to enquiry cart', text: 'Tap “Add to enquiry cart” on the sarees you like. You can change the quantity later.' },
              { n: '3', title: 'Send on WhatsApp', text: 'Open the enquiry cart and tap the WhatsApp button. We reply with availability and price.' },
            ].map((step) => (
              <li key={step.n} className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-brand-100/70">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">
                  {step.n}
                </span>
                <span>
                  <span className="block text-sm font-bold text-ink">{step.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* About our collection */}
      <section className="mx-auto max-w-4xl px-4 pt-14 sm:px-6 lg:px-8">
        <p className="section-label">About our sarees</p>
        <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
          About our saree collection
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
          {shopName} is a family-run saree shop where every saree is chosen by hand for its fabric, colour and finish.
          Our collection brings together timeless sarees that are woven for every moment, from simple daily wear to
          weddings, festivals and family celebrations.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          Every saree in the online collection is part of our real shop stock, and each photo shows the actual colour
          and design you can buy. We add new arrivals regularly, so it is worth checking the collection again before
          your next function or festival.
        </p>
        <h3 className="mt-8 text-base font-bold text-ink">What you will find in our saree collection</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-slate-600">
          <li>Sarees in different fabrics, including silk, cotton, georgette and chiffon, for every season and occasion.</li>
          <li>A wide choice of colours and designs, from classic traditional patterns to light and modern prints.</li>
          <li>Clear prices for every colour on each saree page, so you can plan your budget before you enquire.</li>
          <li>Personal help on WhatsApp or by phone, because our family confirms every enquiry by hand.</li>
        </ul>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
          If you are not sure which saree suits an occasion, tell us the function, your budget and the colours you
          like. We will suggest a few options from our current stock and share real photos with you on WhatsApp.
        </p>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="section-label">Curated for you</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Featured sarees</h2>
          </div>
          <Link href="/catalogue" className="btn-ghost btn-sm hidden sm:inline-flex">
            View all featured sarees <ArrowRight size={15} />
          </Link>
        </div>

        {featured.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {featured.map((p) => (
              <ShopProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Featured sarees are coming soon"
            description="Our newest picks will appear here as soon as they are added to the catalogue."
            action={
              <Link href="/catalogue" className="btn-primary">
                Browse all sarees
              </Link>
            }
          />
        )}
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="bg-brand-50/70 py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="section-label">Shop by style</p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Popular collections</h2>
              </div>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categories.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/catalogue?category=${encodeURIComponent(cat.name)}`}
                  className="group relative overflow-hidden rounded-2xl bg-brand-200 shadow-soft ring-1 ring-white/60"
                >
                  {cat.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="aspect-[4/5] w-full bg-gradient-to-br from-brand-200 to-brand-100" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-brand-950/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <p className="font-display text-lg font-semibold leading-tight text-white">{cat.name}</p>
                    <p className="text-[11px] font-medium text-brand-100">{cat.count} design{cat.count === 1 ? '' : 's'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="section-label">Fresh in store</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">New arrivals</h2>
            </div>
            <Link href="/catalogue" className="btn-ghost btn-sm">
              View all new arrivals <ArrowRight size={15} />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {newArrivals.map((p) => (
              <ShopProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* CTA band */}
      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand-800 px-6 py-12 text-center shadow-lift sm:px-12 lg:py-16">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-600/50 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
          <p className="section-label relative !text-brand-300">Enquire easily</p>
          <h2 className="relative mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold text-white sm:text-4xl">
            Found something you love?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-brand-100 sm:text-[15px]">
            Add sarees to your enquiry cart and send us the list on WhatsApp. We will confirm availability and price.
            Enquiries do not reserve stock — only a confirmed sale does.
          </p>
          <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/catalogue" className="btn btn-lg bg-white text-brand-800 hover:bg-brand-50">
              See the saree collection
            </Link>
            {waNumber && (
              <a href={waHeroLink} target="_blank" rel="noopener noreferrer" className="btn-whatsapp btn-lg">
                <MessageCircle size={18} /> Message us on WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Visit us */}
      <section className="border-t border-brand-100 bg-brand-50/60">
        <div className="mx-auto grid grid-cols-1 max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="section-label">Visit our shop</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">{shopName}</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
              We are a family-run saree boutique, and we enjoy helping every customer find a saree that suits the
              occasion, the budget and the personal style. Come in to feel the fabrics in natural light, or call us
              during shop hours and we will guide you through the latest arrivals.
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
                  <MapPin size={17} />
                </span>
                <div>
                  <p className="font-semibold text-ink">Address</p>
                  <p className="mt-0.5 leading-relaxed text-slate-600">{shop?.address || 'Our full address is being updated.'}</p>
                </div>
              </div>
              {shop?.contactPhone && (
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
                    <Phone size={17} />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">Call us</p>
                    <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="mt-0.5 block text-slate-600 hover:text-brand-700">
                      {shop.contactPhone}
                    </a>
                  </div>
                </div>
              )}
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="btn-primary">
                Contact details <ArrowRight size={16} />
              </Link>
              {waNumber && (
                <a href={waHeroLink} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  <MessageCircle size={17} /> WhatsApp us
                </a>
              )}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-white">
            {visitImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={visitImage} alt={`Saree from ${shopName}`} className="aspect-[5/4] w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-950/40 to-transparent" />
              </>
            ) : (
              <div className="aspect-[5/4] w-full bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500" />
            )}
            <p className="absolute bottom-5 left-5 right-5 font-display text-xl font-semibold text-white">
              “Every saree has a story. Let us help you find yours.”
            </p>
          </div>
        </div>
      </section>
      {/* Saree care and FAQs */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <p className="section-label">Helpful tips</p>
        <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
          Saree care tips that keep your saree fresh
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
          A saree stays beautiful for many years when it is cleaned, folded and stored with care. These simple habits
          protect the colour, the zari work and the fabric from damage.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-slate-600">
          <li>Dry clean silk and heavy work sarees, and wash cotton sarees gently by hand with a mild liquid detergent.</li>
          <li>Fold your saree along a soft cotton cloth and keep it away from direct sunlight and damp walls.</li>
          <li>Change the fold line every few months so that embroidery and zari do not crack along the same crease.</li>
          <li>Air your sarees in the shade for a few hours before a festival, and iron on low heat with a thin cloth on top.</li>
        </ul>

        <div className="mt-14">
          <p className="section-label">Common questions</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Saree questions, answered</h2>
          <div className="mt-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-ink">How do I know the price of a saree?</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                Each saree page shows the selling price for every colour, and our shop owner updates these prices
                directly. If you need help with the total amount for a family order, send your list to us on WhatsApp
                and we will confirm the exact price.
              </p>
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Does adding a saree to my enquiry cart reserve it?</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                No, an enquiry cart only saves your list so you can send it to us easily, and it does not block the
                stock. Our shop stock changes every day, so we confirm availability with you on WhatsApp or by phone
                before we record any sale.
              </p>
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">How do I send an enquiry for more than one saree?</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                Open the saree collection, tap add to enquiry cart on every saree you like, and open the enquiry cart
                page when your list is ready. Press the WhatsApp button there and we will receive all the names,
                colours, quantities and prices in one clear message.
              </p>
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Can I visit the shop and see the sarees in person?</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                Yes, you are always welcome to visit our shop, see the full collection and feel the fabrics in person.
                Call or message us before you come, and we will keep your selected sarees ready so your visit is quick
                and easy.
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
