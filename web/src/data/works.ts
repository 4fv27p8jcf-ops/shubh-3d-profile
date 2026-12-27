export interface WorkLink {
  label: string
  href: string
}

export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  links?: WorkLink[]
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
  visitLabel: 'Live Site',
  detailPlaceholder: 'Project details coming soon.',
  phImageLabel: 'Image / Video',
  phButtonLabel: 'Link button',
  countLabel: (n) => `${n} works`,
  sections: [
    {
      id: 'histopedia',
      no: '01',
      title: 'Histopedia',
      tagline: '1.2M+ Lifetime Impressions · 31k Active on Pinterest',
      items: [
        {
          name: 'Histopedia',
          meta: 'Visual histology & medical reference built in 2020 (updated through 2022, still live). Continues to reach tens of thousands of medical students organically on Pinterest.',
          tags: ['Medical Education', '1.2M+ Views', 'Visual Reference'],
          link: 'https://histopedia19.blogspot.com/',
          links: [
            { label: 'Live Site', href: 'https://histopedia19.blogspot.com/' },
            { label: 'Pinterest', href: 'https://pin.it/4spGSp0dG' },
          ],
          slug: 'histopedia',
        },
      ],
      footer: 'histopedia19.blogspot.com · Pinterest',
    },
    {
      id: 'roundabout',
      no: '02',
      title: 'Roundabout',
      tagline: 'In-House Data Engine · 1M+ Entries Processed',
      items: [
        {
          name: 'Roundabout',
          meta: 'Powered by a custom-built data processor handling 1M+ counselling entries across NEET PG, INI-CET, DNB, and state allotments.',
          tags: ['Data Engine', '1M+ Entries', 'Medical EdTech'],
          link: 'https://roundabout-punjab.vercel.app/',
          links: [
            { label: 'Live Site', href: 'https://roundabout-punjab.vercel.app/' },
            { label: 'Instagram', href: 'https://www.instagram.com/roundabout.med/' },
          ],
          slug: 'roundabout',
        },
      ],
      footer: 'roundabout-punjab.vercel.app · @roundabout.med',
    },
    {
      id: 'aura',
      no: '03',
      title: 'Aura.',
      tagline: 'AI WhatsApp & Telegram Clinic Receptionist',
      items: [
        {
          name: 'Aura.',
          meta: 'Lightweight 24×7 clinic receptionist for inquiries, slot booking, and live OPD token sync. Actively iterating.',
          tags: ['WhatsApp Bot', 'Clinic Ops', 'In Progress'],
          link: 'https://auraclinicbot.netlify.app/',
          links: [
            { label: 'Live Site', href: 'https://auraclinicbot.netlify.app/' },
            { label: 'Instagram', href: 'https://www.instagram.com/aura_cliniks/' },
          ],
          slug: 'aura',
        },
      ],
      footer: 'auraclinicbot.netlify.app · @aura_cliniks',
    },
    {
      id: 'lumi',
      no: '04',
      title: 'lumi',
      tagline: 'Mobile-First Prescription Cross-Check',
      items: [
        {
          name: 'lumi',
          meta: '"Let\'s shed some light on your meds." Flags salt overlaps and drug-drug interactions across multi-specialist prescriptions into a doctor-ready summary. Actively evolving.',
          tags: ['Patient Tool', 'Mobile-First', 'In Progress'],
          link: 'https://lumi-med.vercel.app/',
          links: [{ label: 'Live Site', href: 'https://lumi-med.vercel.app/' }],
          slug: 'lumi',
        },
      ],
      footer: 'lumi-med.vercel.app',
    },
  ],
}

export const WORKS: Record<'zh' | 'en', WorksLang> = {
  en: EN_WORKS,
  zh: EN_WORKS,
}

// Unified logo covers under public/works/covers/; falls back to the numbered gradient card if missing.
export const SECTION_COVERS: Record<string, string> = {
  histopedia: `${import.meta.env.BASE_URL}works/covers/histopedia.jpg`,
  roundabout: `${import.meta.env.BASE_URL}works/covers/roundabout.jpg`,
  aura: `${import.meta.env.BASE_URL}works/covers/aura.jpg`,
  lumi: `${import.meta.env.BASE_URL}works/covers/lumi.png`,
}

export function sectionCount(section: WorkSection): number {
  if (section.items) return section.items.length
  if (section.groups) return section.groups.reduce((n, g) => n + g.items.length, 0)
  return 0
}
