import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  Briefcase,
  Camera,
  ChevronRight,
  Compass,
  Crosshair,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Mail,
  Palette,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import {
  BodyText,
  CmsButton,
  MonoLabel,
  SectionTitle,
  StatusPill,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { ScreenScaffold } from '@/components/ui/FormControls';

interface SiteSectionLink {
  route: string;
  scopeBadge: string;
  componentTag: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size: number; color: string }>;
}

const HOMEPAGE_AND_GLOBAL_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/settings',
    scopeBadge: 'PAGE: / (HOMEPAGE) & FOOTER',
    componentTag: 'Hero, Badges, 3D Canvas & Grid',
    title: 'Homepage Hero, Badges & Engine',
    description:
      'Headline, statement, Polaroid photo badge, archival date stamp, 3D interactive sculpture, continuous animated grid, and section sequence.',
    icon: Home,
  },
  {
    route: '/(tabs)/studio/navigation',
    scopeBadge: 'GLOBAL: ALL PAGES',
    componentTag: 'Top Header & Main Menu',
    title: 'Header Navigation & Logo',
    description:
      'Controls the top navigation bar, brand logo text, menu links (Work, About, Journal, Contact), and primary "Let’s Talk" CTA button.',
    icon: Compass,
  },
  {
    route: '/(tabs)/studio/design-tokens',
    scopeBadge: 'GLOBAL: CSS & STYLING',
    componentTag: 'Design System & Theme Lab',
    title: 'Website Theme & Colors',
    description:
      'Controls global Light and Dark theme palettes (background, cards, text, accents, borders) with live WCAG 2.1 contrast audits.',
    icon: Palette,
  },
] as const;

const ABOUT_PAGE_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/profile',
    scopeBadge: 'PAGE: /about & HERO AVATAR',
    componentTag: 'Identity, Bio & Portrait',
    title: 'Personal Bio & Portrait',
    description:
      'Controls your display name, studio role, bio paragraph, philosophy quote, availability badge, portrait photo, and social links.',
    icon: User,
  },
  {
    route: '/(tabs)/studio/skills',
    scopeBadge: 'PAGES: / & /about',
    componentTag: 'Tool Pills & 1-5 Dots',
    title: 'Skills & Creative Tools',
    description:
      'Controls the interactive tool pills (Figma, Blender, Next.js, etc.) with 1 to 5 dot proficiency levels and category grouping.',
    icon: Wrench,
  },
  {
    route: '/(tabs)/studio/experience',
    scopeBadge: 'PAGE: /about',
    componentTag: 'Work History & Timeline',
    title: 'Career & Experience Timeline',
    description:
      'Controls the career timeline cards, company names, studio roles, responsibilities, and employment dates.',
    icon: Briefcase,
  },
  {
    route: '/(tabs)/studio/education',
    scopeBadge: 'PAGE: /about',
    componentTag: 'Academic Degrees & Credentials',
    title: 'Education & Degrees',
    description:
      'Controls university degrees, institutions, specializations, graduation years, and academic honors.',
    icon: GraduationCap,
  },
] as const;

const PORTFOLIO_AND_WORKS_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/portfolio',
    scopeBadge: 'PAGE: /work & /',
    componentTag: 'Projects & Case Studies',
    title: 'Curated Works & Projects',
    description:
      'Interactive case studies, deliverable tags, tools used, metrics, rich block layouts, and project categories.',
    icon: Briefcase,
  },
  {
    route: '/(tabs)/portfolio',
    scopeBadge: 'PAGE: /work',
    componentTag: 'Artworks & Graphic Design',
    title: 'Graphic Design & Artworks',
    description:
      'Posters, typography marks, event branding, brand identity systems, and visual compositions.',
    icon: ImageIcon,
  },
  {
    route: '/(tabs)/portfolio',
    scopeBadge: 'PAGE: /work',
    componentTag: 'Photographic Showcase',
    title: 'Photography & Lookbooks',
    description:
      'Curated captures, street photography, architecture series, and full EXIF lens/camera metadata.',
    icon: Camera,
  },
  {
    route: '/(tabs)/portfolio',
    scopeBadge: 'PAGE: /journal',
    componentTag: 'Editorial Articles',
    title: 'Journal & Design Essays',
    description:
      'Longform thought leadership essays, case study narratives, and engineering perspectives.',
    icon: BookOpen,
  },
] as const;

const CONTACT_AND_FOOTER_SECTIONS: readonly SiteSectionLink[] = [
  {
    route: '/(tabs)/studio/contact',
    scopeBadge: 'PAGE: /contact & FOOTER',
    componentTag: 'Form & Colophon',
    title: 'Contact Form & Global Colophon',
    description:
      'Contact page headline, collaboration CTA, response time guarantee, public email, and typeset footer colophon note.',
    icon: Mail,
  },
  {
    route: '/(tabs)/inbox',
    scopeBadge: 'INBOX: CLIENT INQUIRIES',
    componentTag: 'Inbound Inquiries',
    title: 'Client Inquiries & Messages',
    description:
      'Review inbound client messages submitted via the website contact form with rate-limiting and spam protection.',
    icon: Mail,
  },
] as const;

export default function StudioHubScreen(): React.JSX.Element {
  const { colors, space } = useCmsTheme();
  const session = useAdminSession();
  const router = useRouter();

  return (
    <ScreenScaffold
      title="Site & Pages"
      subtitle="PAGE-BY-PAGE WEBSITE CONFIGURATION"
      rightSlot={
        session.status === 'authorized' ? <StatusPill status={session.admin.role} /> : undefined
      }
    >
      {/* Scope Guide Banner */}
      <SurfaceCard
        style={{
          gap: space[2],
          borderLeftWidth: 3,
          borderLeftColor: colors.accent,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <Sparkles size={16} color={colors.accent} />
          <MonoLabel color={colors.accent}>VISUAL ELEMENT MAP</MonoLabel>
        </View>
        <BodyText small muted>
          Every item below is mapped directly to a visible section of your public website. Select any
          section to edit its live text, images, layout, or color tokens.
        </BodyText>
      </SurfaceCard>

      {/* Visual Studio Inspector Card */}
      <SurfaceCard
        elevated
        style={{
          gap: space[3],
          borderColor: colors.accent,
          borderWidth: 1,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <MonoLabel color={colors.accent}>CLICK-TO-EDIT INSPECTOR</MonoLabel>
          <StatusPill status="published" />
        </View>
        <View style={{ gap: 2 }}>
          <SectionTitle>Visual Studio Inspector</SectionTitle>
          <BodyText small muted>
            Select any element on any page of your website to directly edit headlines, badges, photos,
            colors, or typography in real time.
          </BodyText>
        </View>
        <CmsButton
          label="Open Visual Studio Inspector"
          variant="solid"
          icon={<Crosshair size={16} color={colors.background} />}
          onPress={() => router.push('/(tabs)/inspector')}
        />
      </SurfaceCard>

      {/* Group 1: Homepage & Global Layout */}
      <View style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accent}>HOMEPAGE & GLOBAL CHROME</MonoLabel>
          <BodyText small muted>
            Controls what visitors see upon landing on `/` and across all page headers/footers
          </BodyText>
        </View>

        {HOMEPAGE_AND_GLOBAL_SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard
              key={item.route}
              onPress={() => router.push(item.route)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space[3],
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceElevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Icon size={20} color={colors.accent} />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <MonoLabel color={colors.accentSecondary}>{item.scopeBadge}</MonoLabel>
                  <MonoLabel color={colors.textSecondary}>• {item.componentTag}</MonoLabel>
                </View>
                <SectionTitle>{item.title}</SectionTitle>
                <BodyText small muted>
                  {item.description}
                </BodyText>
              </View>

              <ChevronRight size={20} color={colors.textSecondary} />
            </SurfaceCard>
          );
        })}
      </View>

      {/* Group 2: Works & Portfolio */}
      <View style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accent}>PORTFOLIO, ARTWORKS & WRITING</MonoLabel>
          <BodyText small muted>
            Controls case studies, posters, photography series, and journal entries
          </BodyText>
        </View>

        {PORTFOLIO_AND_WORKS_SECTIONS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <SurfaceCard
              key={`${item.title}-${idx}`}
              onPress={() => router.push(item.route)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space[3],
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceElevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Icon size={20} color={colors.accent} />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <MonoLabel color={colors.accentSecondary}>{item.scopeBadge}</MonoLabel>
                  <MonoLabel color={colors.textSecondary}>• {item.componentTag}</MonoLabel>
                </View>
                <SectionTitle>{item.title}</SectionTitle>
                <BodyText small muted>
                  {item.description}
                </BodyText>
              </View>

              <ChevronRight size={20} color={colors.textSecondary} />
            </SurfaceCard>
          );
        })}
      </View>

      {/* Group 3: About Me Page */}
      <View style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accent}>ABOUT ME PAGE (/about)</MonoLabel>
          <BodyText small muted>
            Controls the personal narrative, bio photo, skills & tools grid, and career timeline
          </BodyText>
        </View>

        {ABOUT_PAGE_SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard
              key={item.route}
              onPress={() => router.push(item.route)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space[3],
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceElevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Icon size={20} color={colors.accent} />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <MonoLabel color={colors.accentSecondary}>{item.scopeBadge}</MonoLabel>
                  <MonoLabel color={colors.textSecondary}>• {item.componentTag}</MonoLabel>
                </View>
                <SectionTitle>{item.title}</SectionTitle>
                <BodyText small muted>
                  {item.description}
                </BodyText>
              </View>

              <ChevronRight size={20} color={colors.textSecondary} />
            </SurfaceCard>
          );
        })}
      </View>

      {/* Group 4: Contact & Footer */}
      <View style={{ gap: space[3] }}>
        <View style={{ gap: 2 }}>
          <MonoLabel color={colors.accent}>CONTACT & INBOX (/contact)</MonoLabel>
          <BodyText small muted>
            Controls contact page options, response time note, and incoming client inquiries
          </BodyText>
        </View>

        {CONTACT_AND_FOOTER_SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard
              key={item.route}
              onPress={() => router.push(item.route)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space[3],
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: colors.surfaceElevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Icon size={20} color={colors.accent} />
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <MonoLabel color={colors.accentSecondary}>{item.scopeBadge}</MonoLabel>
                  <MonoLabel color={colors.textSecondary}>• {item.componentTag}</MonoLabel>
                </View>
                <SectionTitle>{item.title}</SectionTitle>
                <BodyText small muted>
                  {item.description}
                </BodyText>
              </View>

              <ChevronRight size={20} color={colors.textSecondary} />
            </SurfaceCard>
          );
        })}
      </View>
    </ScreenScaffold>
  );
}
