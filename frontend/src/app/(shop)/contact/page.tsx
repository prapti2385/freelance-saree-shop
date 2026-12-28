import Link from 'next/link';
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { whatsappLink } from '@/lib/format';
import { getPublicProducts, getShopInfo, shopDisplayName } from '@/lib/seo';

export default async function ContactPage() {
  const [shop, list] = await Promise.all([getShopInfo(), getPublicProducts('?limit=4&sort=newest')]);
  const bannerImage = list?.items.find((p) => p.images[0]?.url)?.images[0]?.url ?? null;

  const shopName = shopDisplayName(shop);
  const waNumber = shop?.whatsappNumber || '';
  const phone = shop?.contactPhone || '';

  return (
    <div className="bg-white">
      <section className="border-b border-brand-200/70 bg-brand-50">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-14 lg:pt-14">
          <p className="section-label">We would love to help</p>
          <h1 className="mt-2 font-display text-4xl font-normal tracking-tight text-ink sm:text-5xl">Visit our shop</h1>
          <p className="mt-4 max-w-xl text-[15.5px] leading-[1.8] text-slate-600">
            Visit our shop to see the full collection, or contact us on WhatsApp or phone. We reply personally during
            shop hours.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8 lg:py-16">
        {/* Contact details */}
        <div className="space-y-8 lg:col-span-5">
          <div className="border-t border-ink/70 pt-5">
            <h2 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
              <MapPin size={18} className="text-gold" /> {shopName}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
              {shop?.address || 'Our full address will be updated soon.'}
            </p>
            {shop?.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm mt-4"
              >
                Open in Google Maps
              </a>
            )}
          </div>

          <div className="border-t border-ink/70 pt-5">
            <h2 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
              <MessageCircle size={18} className="text-gold" /> WhatsApp enquiry
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
              {waNumber ? `Message us on WhatsApp at ${waNumber}. Share a saree name or send your enquiry cart.` : 'WhatsApp number will be updated soon.'}
            </p>
            {waNumber && (
              <a
                href={whatsappLink(waNumber, `Namaste ${shopName}! I would like to enquire about your sarees.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp btn-sm mt-4"
              >
                <MessageCircle size={15} /> Start a chat
              </a>
            )}
          </div>

          <div className="border-t border-ink/70 pt-5">
            <h2 className="flex items-center gap-2 font-display text-2xl font-normal text-ink">
              <Phone size={18} className="text-gold" /> Call us
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
              {phone ? `Talk to us at ${phone}.` : 'Phone number will be updated soon.'}
            </p>
            {phone && (
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-secondary btn-sm mt-4">
                <Phone size={15} /> Call {phone}
              </a>
            )}
            {shop?.email && (
              <a
                href={`mailto:${shop.email}`}
                className="mt-4 flex items-center gap-2 text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
              >
                <Mail size={15} /> {shop.email}
              </a>
            )}
          </div>
        </div>

        {/* Visit and before you come */}
        <div className="space-y-8 lg:col-span-7">
          <figure>
            <div className="relative overflow-hidden border border-brand-200 bg-brand-100">
              {bannerImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerImage}
                  alt={`Saree from ${shopName}`}
                  className="aspect-[4/3] w-full object-cover sm:aspect-[16/9]"
                />
              ) : (
                <div className="weave-blue aspect-[4/3] w-full bg-brand-100 sm:aspect-[16/9]" />
              )}
            </div>
            <figcaption className="mt-5 border-l-2 border-gold pl-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-500">Plan your visit</p>
              <h2 className="mt-1 font-display text-2xl font-normal text-ink sm:text-3xl">
                See, touch and drape your favourites
              </h2>
            </figcaption>
          </figure>

          <div className="border border-brand-200 bg-brand-50 p-6 sm:p-7">
            <h2 className="font-display text-2xl font-normal text-ink">Before you visit or enquire</h2>
            <ul className="mt-4 space-y-3 text-[15px] leading-[1.75] text-slate-600">
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Our online catalogue shows sarees from our shop stock. Availability changes daily.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Add sarees to the enquiry cart and send the list on WhatsApp. We confirm availability first.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>Enquiries do not reserve stock. A saree is sold only when we confirm the sale and record it.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                <span>For visits, call or message us and we will keep your selected sarees ready for you.</span>
              </li>
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/catalogue" className="btn-primary">
                Browse the collection <ArrowRight size={16} />
              </Link>
              {waNumber && (
                <a
                  href={whatsappLink(waNumber, `Namaste ${shopName}! I would like to know more about your sarees.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp"
                >
                  <MessageCircle size={17} /> WhatsApp us
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
