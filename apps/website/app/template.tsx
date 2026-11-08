import type { ReactNode } from 'react';
import { PageTransitionShell } from '@/animations/page-transition';

export default function RootTemplate({ children }: { children: ReactNode }) {
  return <PageTransitionShell>{children}</PageTransitionShell>;
}
