import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-50 px-6 text-center">
      <div aria-hidden className="weave-blue pointer-events-none absolute inset-0" />
      <div className="relative">
        <p className="section-label justify-center">Page not found</p>
        <h1 className="mt-4 font-display text-4xl font-normal tracking-tight text-ink sm:text-5xl">
          This page has wandered off the rack.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-slate-600">
          This page has wandered off the rack. It does not exist, or it has moved. Try the collection or go back to the
          home page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            Go home
          </Link>
          <Link href="/catalogue" className="btn-secondary">
            View collection
          </Link>
        </div>
      </div>
    </div>
  );
}
