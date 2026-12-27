export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  slug?: string
}

export interface WorkGroup {
  heading: string
  items: string[]
}

export interface WorkSection {
  id: string
  no: string
  title: string
  tagline: string
  items?: WorkListItem[]
  groups?: WorkGroup[]
  awards?: string[]
  footer?: string
}

export interface WorksLang {
  title: string
  closeLabel: string
  openLabel: string
  hint: string
  awardsLabel: string
  visitLabel: string
  detailPlaceholder: string
  phImageLabel: string
  phButtonLabel: string
  countLabel: (n: number) => string
  sections: WorkSection[]
}

const EN_WORKS: WorksLang = {
  title: 'Works',
  closeLabel: 'Back',
  openLabel: 'Explore',
  hint: 'Keep scrolling',
  awardsLabel: 'Awards',
  visitLabel: 'Visit site',
  detailPlaceholder: 'Project details coming soon.',
  phImageLabel: 'Image / Video',
  phButtonLabel: 'Link button',
  countLabel: (n) => `${n} works`,
  sections: [
    {
      id: 'roundabout',
      no: '01',
      title: 'Roundabout',
      tagline: 'NEET PG & INI-CET Counselling Engine',
      items: [
        {
          name: 'Roundabout',
          meta: 'All India · DNB · INI-CET · Punjab closing ranks across 5 sessions',
          tags: ['Web App', 'Medical EdTech', 'Data'],
          link: 'https://roundabout-punjab.vercel.app/',
          slug: 'roundabout',
        },
      ],
      footer: 'The Long Coat Co. · roundabout-punjab.vercel.app',
    },
    {
      id: 'aura',
      no: '02',
      title: 'Aura.',
      tagline: '24×7 AI Clinic Receptionist',
      items: [
        {
          name: 'Aura.',
          meta: 'WhatsApp & Telegram receptionist built for modern clinics',
          tags: ['AI Agent', 'Clinic Ops', 'Product Design'],
          link: 'https://auraclinicbot.netlify.app/',
          slug: 'aura',
        },
      ],
      footer: 'The Long Coat Co. · auraclinicbot.netlify.app',
    },
    {
      id: 'lumi',
      no: '03',
      title: 'lumi',
      tagline: 'Prescription Cross-Check App',
      items: [
        {
          name: 'lumi',
          meta: 'Mobile-first tool to spot salt overlaps and interactions',
          tags: ['HealthTech', 'Mobile Web', 'UX'],
          link: 'https://lumi-med.vercel.app/',
          slug: 'lumi',
        },
      ],
      footer: 'The Long Coat Co. · lumi-med.vercel.app',
    },
    {
      id: 'histopedia',
      no: '04',
      title: 'Histopedia',
      tagline: 'First-Year MBBS Origin Project',
      items: [
        {
          name: 'Histopedia',
          meta: 'Clean visual references for histology and core medical concepts',
          tags: ['Origin Project', 'Medical Education', 'Design'],
          link: 'https://www.instagram.com/thelongcoat_india/',
          slug: 'histopedia',
        },
      ],
      footer: '@thelongcoat_india',
    },
  ],
}

export const WORKS: Record<'zh' | 'en', WorksLang> = {
  en: EN_WORKS,
  zh: EN_WORKS,
}

export const SECTION_COVERS: Record<string, string> = {}

export function sectionCount(section: WorkSection): number {
  if (section.items) return section.items.length
  if (section.groups) return section.groups.reduce((n, g) => n + g.items.length, 0)
  return 0
}
