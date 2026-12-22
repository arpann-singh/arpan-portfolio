import type { Metadata } from 'next';
import { getCvData } from '@/lib/portfolio-data';
import { CvView } from '@/features/cv/cv-view';

export const metadata: Metadata = {
  title: 'Curriculum Vitae / Resume · Arpan Singh',
  description:
    'Curriculum Vitae and systems engineering dossier of Arpan Singh: Full-Stack & Flutter Engineer, Cloud Platforms, Computer Vision, and Creative Tech Lead.',
};

export default async function CvPage() {
  const data = await getCvData();
  return (
    <CvView
      shell={data.shell}
      projects={data.projects}
      skills={data.skills}
      experience={data.experience}
      education={data.education}
      artworksCount={data.artworksCount}
      photosCount={data.photosCount}
      collectionsCount={data.collectionsCount}
    />
  );
}
