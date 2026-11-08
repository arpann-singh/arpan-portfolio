import type { Metadata } from 'next';
import { AboutView } from '@/features/about/about-view';
import { getAboutData } from '@/lib/portfolio-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getAboutData();
  return buildPageMetadata({
    path: '/about',
    title: 'About',
    description: shell.profile.shortBio || shell.settings.seo.description,
    defaults: shell.settings.seo,
    fallbackImage: shell.profile.portrait,
  });
}

export default async function AboutPage() {
  const { shell, skills, experience, education, photos } = await getAboutData();
  return (
    <AboutView
      profile={shell.profile}
      skills={skills}
      experience={experience}
      education={education}
      photos={photos}
      sectionLayout={shell.designTokens.sectionLayout}
    />
  );
}
