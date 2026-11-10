import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  Briefcase,
  Camera,
  Compass,
  Crosshair,
  Database,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Mail,
  Palette,
  User,
  Wrench,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { useAdminRuntime } from '@/hooks/use-api-client';
import {
  CmsButton,
  ListGroup,
  ListItem,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold } from '@/components/ui/FormControls';

type IconComp = React.ComponentType<{ size: number; color: string }>;

interface SiteSectionLink {
  route: string;
  overline: string;
  title: string;
  description: string;
  icon: IconComp;
  tone: 'primary' | 'secondary' | 'tertiary' | 'neutral';
}

const HOMEPAGE_AND_GLOBAL_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/settings',
    overline: 'PAGE: / · HERO & ENGINE',
    title: 'Homepage Hero, Badges & Grid',
    description:
      'Headline, statement, Polaroid badge, archival date stamp, 3D sculpture & section sequence.',
    icon: Home,
    tone: 'primary',
  },
  {
    route: '/(tabs)/studio/navigation',
    overline: 'GLOBAL · HEADER & CTA',
    title: 'Header Navigation & Logo',
    description:
      'Top navigation bar, brand logo text, menu links (Work, About, Journal, Contact) & CTA button.',
    icon: Compass,
    tone: 'secondary',
  },
  {
    route: '/(tabs)/studio/design-tokens',
    overline: 'GLOBAL · DESIGN SYSTEM',
    title: 'Website Theme & Colors',
    description:
      'Global Light and Dark theme palettes (background, cards, text, accents) with WCAG 2.1 checks.',
    icon: Palette,
    tone: 'tertiary',
  },
] as const;

const ABOUT_PAGE_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/profile',
    overline: 'PAGE: /about · IDENTITY',
    title: 'Personal Bio & Portrait',
    description:
      'Display name, studio role, bio narrative, philosophy quote, availability badge & social links.',
    icon: User,
    tone: 'primary',
  },
  {
    route: '/(tabs)/studio/skills',
    overline: 'PAGES: / & /about · TOOLKIT',
    title: 'Skills & Creative Tools',
    description:
      'Interactive tool pills (Figma, Blender, Next.js) with 1–5 dot proficiency levels & categories.',
    icon: Wrench,
    tone: 'secondary',
  },
  {
    route: '/(tabs)/studio/experience',
    overline: 'PAGE: /about · CAREER',
    title: 'Career & Experience Timeline',
    description:
      'Career timeline cards, company names, studio roles, responsibilities & employment dates.',
    icon: Briefcase,
    tone: 'tertiary',
  },
  {
    route: '/(tabs)/studio/education',
    overline: 'PAGE: /about · ACADEMICS',
    title: 'Education & Degrees',
    description:
      'University degrees, institutions, specializations, graduation years & academic honors.',
    icon: GraduationCap,
    tone: 'neutral',
  },
] as const;

const PORTFOLIO_AND_WORKS_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/portfolio',
    overline: 'PAGES: /work & /',
    title: 'Curated Works & Projects',
    description:
      'Interactive case studies, deliverable tags, tools used, metrics, rich blocks & categories.',
    icon: Briefcase,
    tone: 'primary',
  },
  {
    route: '/(tabs)/portfolio',
    overline: 'PAGE: /work · VISUALS',
    title: 'Graphic Design & Artworks',
    description: 'Posters, typography marks, event branding, brand identity systems & compositions.',
    icon: ImageIcon,
    tone: 'secondary',
  },
  {
    route: '/(tabs)/portfolio',
    overline: 'PAGE: /work · GALLERY',
    title: 'Photography & Lookbooks',
    description: 'Curated captures, street photography, architecture series & EXIF lens metadata.',
    icon: Camera,
    tone: 'tertiary',
  },
  {
    route: '/(tabs)/portfolio',
    overline: 'PAGE: /journal · EDITORIAL',
    title: 'Journal & Design Essays',
    description: 'Longform essays, case study write-ups & creative engineering perspectives.',
    icon: BookOpen,
    tone: 'neutral',
  },
] as const;

const CONTACT_AND_FOOTER_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/contact',
    overline: 'PAGE: /contact & FOOTER',
    title: 'Contact Form & Global Colophon',
    description:
      'Contact page headline, collaboration CTA, response time guarantee, email & footer colophon.',
    icon: Mail,
    tone: 'primary',
  },
  {
    route: '/(tabs)/inbox',
    overline: 'INBOX · CLIENT INQUIRIES',
    title: 'Client Inquiries & Messages',
    description: 'Review inbound client messages submitted via the website contact form.',
    icon: Mail,
    tone: 'tertiary',
  },
] as const;

export default function StudioHubScreen(): React.JSX.Element {
  const { md, space, type } = useCmsTheme();
  const session = useAdminSession();
  const { connectionStatus, lastLatencyMs } = useAdminRuntime();
  const router = useRouter();
  const go = (route: string) => router.push(route as never);

  return (
    <ScreenScaffold
      title="Site & Pages"
      subtitle="PAGE-BY-PAGE CONFIGURATION"
      rightSlot={
        session.status === 'authorized' ? <StatusPill status={session.admin.role} /> : undefined
      }
    >
      {/* Hero Card: Visual Studio Inspector */}
      <SurfaceCard tone="primary" style={{ gap: space[3], padding: space[5] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ ...type.labelMd, color: md.onPrimaryContainer, textTransform: 'uppercase' }}>
            Click-to-Edit Workbench
          </Text>
          <StatusPill status="published" />
        </View>
        <View style={{ gap: 4 }}>
          <Text style={{ ...type.headlineSm, color: md.onPrimaryContainer }}>
            Visual Studio Inspector
          </Text>
          <Text style={{ ...type.bodyMd, color: md.onPrimaryContainer, opacity: 0.85 }}>
            Inspect and edit any headline, Polaroid badge, photo, or theme token across your website
            in one unified view.
          </Text>
        </View>
        <CmsButton
          label="Open Visual Inspector"
          icon={<Crosshair size={16} color={md.onPrimary} />}
          onPress={() => go('/(tabs)/inspector')}
        />
      </SurfaceCard>

      {/* Firebase & Firestore Diagnostics Link */}
      <ListGroup>
        <ListItem
          overline={
            connectionStatus === 'connected'
              ? `FIREBASE & FIRESTORE · LIVE (${lastLatencyMs ?? 1} MS)`
              : 'FIREBASE & FIRESTORE · DIAGNOSTICS'
          }
          title="Firebase & Cloud Firestore Diagnostics"
          subtitle="Check live connection to portfolio-arpan, inspect latency, and configure USB/LAN bridge."
          icon={Database}
          iconTone={connectionStatus === 'connected' ? 'primary' : 'tertiary'}
          onPress={() => go('/(tabs)/studio/diagnostics')}
        />
      </ListGroup>

      {/* Group 1: Homepage & Global Chrome */}
      <View style={{ gap: space[2] }}>
        <SectionHeader title="Homepage & global" overline="Landing & Chrome" />
        <ListGroup>
          {HOMEPAGE_AND_GLOBAL_SECTIONS.map((item) => (
            <ListItem
              key={item.route}
              overline={item.overline}
              title={item.title}
              subtitle={item.description}
              icon={item.icon}
              iconTone={item.tone}
              onPress={() => go(item.route)}
            />
          ))}
        </ListGroup>
      </View>

      {/* Group 2: About Me Page */}
      <View style={{ gap: space[2] }}>
        <SectionHeader title="About me (/about)" overline="Identity & Resume" />
        <ListGroup>
          {ABOUT_PAGE_SECTIONS.map((item) => (
            <ListItem
              key={item.route}
              overline={item.overline}
              title={item.title}
              subtitle={item.description}
              icon={item.icon}
              iconTone={item.tone}
              onPress={() => go(item.route)}
            />
          ))}
        </ListGroup>
      </View>

      {/* Group 3: Portfolio & Writing */}
      <View style={{ gap: space[2] }}>
        <SectionHeader title="Portfolio & journal" overline="Works & Writing" />
        <ListGroup>
          {PORTFOLIO_AND_WORKS_SECTIONS.map((item, idx) => (
            <ListItem
              key={`${item.title}-${idx}`}
              overline={item.overline}
              title={item.title}
              subtitle={item.description}
              icon={item.icon}
              iconTone={item.tone}
              onPress={() => go(item.route)}
            />
          ))}
        </ListGroup>
      </View>

      {/* Group 4: Contact & Footer */}
      <View style={{ gap: space[2] }}>
        <SectionHeader title="Contact & footer" overline="Inquiries & Colophon" />
        <ListGroup>
          {CONTACT_AND_FOOTER_SECTIONS.map((item) => (
            <ListItem
              key={item.route}
              overline={item.overline}
              title={item.title}
              subtitle={item.description}
              icon={item.icon}
              iconTone={item.tone}
              onPress={() => go(item.route)}
            />
          ))}
        </ListGroup>
      </View>
    </ScreenScaffold>
  );
}
