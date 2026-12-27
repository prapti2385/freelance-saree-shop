import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-50 px-6 text-center">
      <p className="section-label">Page not found</p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-ink">This page has wandered off the rack.</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
        The page you are looking for does not exist, or it has moved. Try the collection or go back to the home page.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">
          Go home
        </Link>
        <Link href="/catalogue" className="btn-secondary">
          View collection
        </Link>
      </div>
    </div>
  );
}
