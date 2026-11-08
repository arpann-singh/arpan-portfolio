import type { Metadata } from 'next';
import { DesignSystemShowcase } from '@/features/design-system/design-system-showcase';

export const metadata: Metadata = {
  title: 'Design System Specimen',
  description: 'Internal live token and editorial grid specimen for The Digital Creative Studio.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
