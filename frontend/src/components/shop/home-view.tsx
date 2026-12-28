import Link from 'next/link';
import { ArrowRight, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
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
      {/* Hero: a magazine cover. Words on the left, one real saree photo on the right. */}
      <section className="relative border-b border-brand-200/70 bg-brand-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-9 sm:px-6 lg:grid-cols-12 lg:gap-0 lg:px-8 lg:pb-20 lg:pt-12">
          <div className="flex flex-col justify-center lg:col-span-7 lg:pr-16">
            <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-600">
              <span aria-hidden className="h-px w-8 bg-gold" />
              Handpicked Indian sarees
            </p>
            <h1 className="mt-5 font-display text-[40px] font-normal leading-[1.03] tracking-[-0.02em] text-ink sm:text-[52px] lg:text-[54px] xl:text-[62px]">
              Timeless sarees,
              <br />
              <span className="text-brand-500">woven for every moment.</span>
            </h1>
            <p className="mt-6 max-w-lg text-[15.5px] leading-[1.8] text-slate-600">
              {shop?.tagline && <span className="font-semibold text-ink">{shop.tagline}. </span>}
              {shopName} brings you timeless sarees, woven for every moment. Browse the collection, add your
              favourites to the enquiry cart, and message us on WhatsApp for price and availability. We confirm
              everything personally.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/catalogue" className="btn-primary btn-lg">
                Explore the saree collection <ArrowRight size={17} />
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
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-brand-200 pt-5 text-[13px] text-slate-600">
              <li>Real photos of our stock</li>
              <li>Visit us in store</li>
              <li>No online payment needed</li>
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-md lg:ml-auto lg:max-w-none">
              {heroImage ? (
                <figure>
                  <div className="relative">
                    <div
                      aria-hidden
                      className="absolute -right-3 -top-3 hidden h-full w-full border border-gold/60 lg:block"
                    />
                    <div className="relative overflow-hidden border border-brand-200 bg-brand-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroImage}
                        alt={`Saree from ${shopName}`}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                  </div>
                  {all.length > 0 && (
                    <figcaption className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-brand-300 pt-3">
                      <Link href="/catalogue" className="group block">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-brand-500">
                          In our collection
                        </span>
                        <span className="mt-0.5 flex items-baseline gap-2 font-display text-2xl font-normal text-ink group-hover:text-brand-600">
                          {all.length} design{all.length === 1 ? '' : 's'}
                          <ArrowRight size={17} className="translate-y-0.5 text-brand-500 transition-transform group-hover:translate-x-1" />
                        </span>
                        <span className="block text-[11px] text-slate-500">Tap to see all sarees</span>
                      </Link>
                      <span className="inline-flex items-center gap-2 pb-1 text-[11px] font-medium text-slate-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Available to order today
                      </span>
                    </figcaption>
                  )}
                </figure>
              ) : (
                <div className="weave-blue flex aspect-[4/5] w-full flex-col justify-end border border-brand-200 bg-brand-100 p-7">
                  <span className="font-display text-3xl font-normal text-brand-800">{shopName}</span>
                  <span className="mt-2 max-w-xs text-sm leading-relaxed text-brand-700/80">
                    Our saree collection is being added. Please visit again soon.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip: four short promises, set like a cloth label. */}
      <section className="border-b border-brand-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-6 px-4 py-9 sm:grid-cols-2 sm:gap-y-8 sm:px-6 lg:grid-cols-4 lg:gap-y-0 lg:px-8">
          {[
            { title: 'Handpicked designs', text: 'Every saree is chosen by our family for quality and drape.' },
            { title: 'Real photos', text: 'Photos show the actual sarees available in our shop.' },
            { title: 'Easy WhatsApp enquiry', text: 'Send your list. We confirm availability and price.' },
            { title: 'Family-run boutique', text: 'Visit us in store or call us for personal help.' },
          ].map((item, index) => (
            <div
              key={item.title}
              className={`sm:px-6 lg:border-l lg:border-brand-200 lg:px-7 ${
                index === 0 ? 'sm:pl-0 lg:border-l-0 lg:pl-0' : ''
              } ${index === 2 ? 'sm:pl-0 lg:pl-7' : ''}`}
            >
              <p className="font-display text-lg font-normal text-ink">{item.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How to order */}
      <section className="border-b border-brand-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-4">
            <p className="section-label">Easy to order</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
              Three simple steps
            </h2>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3 lg:col-span-8 lg:gap-10">
            {[
              { n: '01', title: 'Pick your sarees', text: 'Open the collection and tap a saree to see its photos, colours and price.' },
              { n: '02', title: 'Add to enquiry cart', text: 'Tap “Add to enquiry cart” on the sarees you like. You can change the quantity later.' },
              { n: '03', title: 'Send on WhatsApp', text: 'Open the enquiry cart and tap the WhatsApp button. We reply with availability and price.' },
            ].map((step) => (
              <li key={step.n} className="border-t border-ink/70 pt-4">
                <span className="font-display text-2xl font-normal text-gold">{step.n}</span>
                <span className="mt-2 block font-display text-xl font-normal text-ink">{step.title}</span>
                <span className="mt-1.5 block text-[13.5px] leading-relaxed text-slate-600">{step.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* About our collection */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-5">
            <p className="section-label">About our sarees</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
              About our saree collection
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="text-[15.5px] leading-[1.8] text-slate-600">
              {shopName} is a family-run saree shop where every saree is chosen by hand for its fabric, colour and finish.
              Our collection brings together timeless sarees that are woven for every moment, from simple daily wear to
              weddings, festivals and family celebrations.
            </p>
            <p className="mt-4 text-[15.5px] leading-[1.8] text-slate-600">
              Every saree in the online collection is part of our real shop stock, and each photo shows the actual colour
              and design you can buy. We add new arrivals regularly, so it is worth checking the collection again before
              your next function or festival.
            </p>
            <h3 className="mt-9 border-t border-brand-200 pt-6 font-display text-xl font-normal text-ink">
              What you will find in our saree collection
            </h3>
            <ul className="mt-4 space-y-3 text-[15.5px] leading-[1.75] text-slate-600">
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Sarees in different fabrics, including silk, cotton, georgette and chiffon, for every season and occasion.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>A wide choice of colours and designs, from classic traditional patterns to light and modern prints.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Clear prices for every colour on each saree page, so you can plan your budget before you enquire.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Personal help on WhatsApp or by phone, because our family confirms every enquiry by hand.</span>
              </li>
            </ul>
            <p className="mt-5 text-[15.5px] leading-[1.8] text-slate-600">
              If you are not sure which saree suits an occasion, tell us the function, your budget and the colours you
              like. We will suggest a few options from our current stock and share real photos with you on WhatsApp.
            </p>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="border-t border-brand-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex items-end justify-between gap-4 border-b border-brand-200 pb-4">
            <div>
              <p className="section-label">Curated for you</p>
              <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">Featured sarees</h2>
            </div>
            <Link href="/catalogue" className="btn-ghost btn-sm hidden sm:inline-flex">
              View all featured sarees <ArrowRight size={15} />
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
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
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="border-y border-brand-200/70 bg-brand-50">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="border-b border-brand-300 pb-4">
              <p className="section-label">Shop by style</p>
              <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
                Popular collections
              </h2>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-5">
              {categories.map((cat) => (
                <Link key={cat.name} href={`/catalogue?category=${encodeURIComponent(cat.name)}`} className="group block">
                  <div className="overflow-hidden border border-brand-200 bg-brand-100">
                    {cat.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="weave-blue aspect-[4/5] w-full bg-brand-100" />
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 border-x border-b border-brand-200 bg-white px-3 py-2.5">
                    <span className="font-display text-[17px] leading-tight text-ink group-hover:text-brand-600">
                      {cat.name}
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      {cat.count} design{cat.count === 1 ? '' : 's'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex items-end justify-between gap-4 border-b border-brand-200 pb-4">
              <div>
                <p className="section-label">Fresh in store</p>
                <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
                  New arrivals
                </h2>
              </div>
              <Link href="/catalogue" className="btn-ghost btn-sm">
                View all new arrivals <ArrowRight size={15} />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
              {newArrivals.map((p) => (
                <ShopProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA band */}
      <section className="bg-white px-4 pb-14 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden bg-brand-800 px-6 py-12 sm:px-12 lg:py-16">
          <div aria-hidden className="weave-light pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-300">
                <span aria-hidden className="h-px w-8 bg-gold" />
                Enquire easily
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-normal tracking-tight text-white sm:text-4xl">
                Found something you love?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-100 sm:text-[15px]">
                Add sarees to your enquiry cart and send us the list on WhatsApp. We will confirm availability and price.
                Enquiries do not reserve stock — only a confirmed sale does.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <Link href="/catalogue" className="btn btn-lg bg-white text-brand-800 hover:bg-brand-100">
                See the saree collection
              </Link>
              {waNumber && (
                <a href={waHeroLink} target="_blank" rel="noopener noreferrer" className="btn-whatsapp btn-lg">
                  <MessageCircle size={18} /> Message us on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Visit us */}
      <section className="border-t border-brand-200/70 bg-brand-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-14 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <p className="section-label">Visit our shop</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">{shopName}</h2>
            <p className="mt-4 max-w-lg text-[15.5px] leading-[1.8] text-slate-600">
              We are a family-run saree boutique, and we enjoy helping every customer find a saree that suits the
              occasion, the budget and the personal style. Come in to feel the fabrics in natural light, or call us
              during shop hours and we will guide you through the latest arrivals.
            </p>
            <dl className="mt-7 space-y-4 text-sm">
              <div className="grid grid-cols-[88px_1fr] gap-4 border-t border-brand-300 pt-4">
                <dt className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-500">
                  <MapPin size={14} className="text-gold" /> Address
                </dt>
                <dd className="leading-relaxed text-slate-700">
                  {shop?.address || 'Our full address is being updated.'}
                </dd>
              </div>
              {shop?.contactPhone && (
                <div className="grid grid-cols-[88px_1fr] gap-4 border-t border-brand-300 pt-4">
                  <dt className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-500">
                    <Phone size={14} className="text-gold" /> Call us
                  </dt>
                  <dd>
                    <a
                      href={`tel:${shop.contactPhone.replace(/\s/g, '')}`}
                      className="text-slate-700 underline-offset-4 hover:text-brand-700 hover:underline"
                    >
                      {shop.contactPhone}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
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
          <div className="lg:col-span-6">
            <figure>
              <div className="relative">
                <div aria-hidden className="absolute -bottom-3 -left-3 hidden h-full w-full border border-gold/60 lg:block" />
                <div className="relative overflow-hidden border border-brand-200 bg-brand-100">
                  {visitImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={visitImage} alt={`Saree from ${shopName}`} className="aspect-[5/4] w-full object-cover" />
                  ) : (
                    <div className="weave-blue aspect-[5/4] w-full bg-brand-100" />
                  )}
                </div>
              </div>
              <figcaption className="mt-5 border-l-2 border-gold pl-4 font-display text-xl leading-snug text-ink sm:text-2xl">
                “Every saree has a story. Let us help you find yours.”
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Saree care */}
      <section className="border-t border-brand-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-5">
            <p className="section-label">Helpful tips</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
              Saree care tips that keep your saree fresh
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.8] text-slate-600">
              A saree stays beautiful for many years when it is cleaned, folded and stored with care. These simple habits
              protect the colour, the zari work and the fabric from damage.
            </p>
          </div>
          <ul className="space-y-4 text-[15.5px] leading-[1.75] text-slate-600 lg:col-span-7 lg:border-l lg:border-brand-200 lg:pl-12">
            <li className="flex gap-3">
              <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
              <span>Dry clean silk and heavy work sarees, and wash cotton sarees gently by hand with a mild liquid detergent.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
              <span>Fold your saree along a soft cotton cloth and keep it away from direct sunlight and damp walls.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
              <span>Change the fold line every few months so that embroidery and zari do not crack along the same crease.</span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
              <span>Air your sarees in the shade for a few hours before a festival, and iron on low heat with a thin cloth on top.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-brand-200/70 bg-brand-50">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-4">
            <p className="section-label">Common questions</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">
              Saree questions, answered
            </h2>
          </div>
          <div className="divide-y divide-brand-200 border-t border-ink/70 lg:col-span-8">
            <div className="py-6">
              <h3 className="font-display text-xl font-normal text-ink">How do I know the price of a saree?</h3>
              <p className="mt-2 text-[15.5px] leading-[1.8] text-slate-600">
                Each saree page shows the selling price for every colour, and our shop owner updates these prices
                directly. If you need help with the total amount for a family order, send your list to us on WhatsApp
                and we will confirm the exact price.
              </p>
            </div>
            <div className="py-6">
              <h3 className="font-display text-xl font-normal text-ink">Does adding a saree to my enquiry cart reserve it?</h3>
              <p className="mt-2 text-[15.5px] leading-[1.8] text-slate-600">
                No, an enquiry cart only saves your list so you can send it to us easily, and it does not block the
                stock. Our shop stock changes every day, so we confirm availability with you on WhatsApp or by phone
                before we record any sale.
              </p>
            </div>
            <div className="py-6">
              <h3 className="font-display text-xl font-normal text-ink">How do I send an enquiry for more than one saree?</h3>
              <p className="mt-2 text-[15.5px] leading-[1.8] text-slate-600">
                Open the saree collection, tap add to enquiry cart on every saree you like, and open the enquiry cart
                page when your list is ready. Press the WhatsApp button there and we will receive all the names,
                colours, quantities and prices in one clear message.
              </p>
            </div>
            <div className="py-6">
              <h3 className="font-display text-xl font-normal text-ink">Can I visit the shop and see the sarees in person?</h3>
              <p className="mt-2 text-[15.5px] leading-[1.8] text-slate-600">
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
