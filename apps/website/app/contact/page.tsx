import type { Metadata } from 'next';
import { ContactView } from '@/features/contact/contact-view';
import { getContactData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getContactData();
  return buildPageMetadata({
    path: '/contact',
    title: 'Contact',
    description: shell.settings.contact.collaborationCta,
    defaults: shell.settings.seo,
  });
}

export default async function ContactPage() {
  const { shell } = await getContactData();
  return <ContactView profile={shell.profile} contact={shell.settings.contact} />;
}
