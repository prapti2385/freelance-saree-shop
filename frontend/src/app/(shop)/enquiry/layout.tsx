import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Enquiry Cart' },
  description: 'Review your selected sarees and send your enquiry to the shop on WhatsApp.',
  alternates: { canonical: '/enquiry' },
  robots: { index: false, follow: true },
};

export default function EnquiryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
