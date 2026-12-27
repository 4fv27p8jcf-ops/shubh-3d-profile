import { motion } from 'framer-motion'
import { SOCIAL_ICONS } from './SocialIcons'
import { FOCUS_POINTS } from '../data/focusPoints'

const SOCIAL_LINKS: { id: string; label: string; href: string }[] = []

interface ResumeGroup {
  heading?: string
  logoImg?: string
  sub?: string
  link?: string
  items?: string[]
  links?: { id: string; label: string; href: string }[]
}
interface ResumeEntry {
  period: string
  place: string
  role?: string
  logo?: { src: string; alt: string }
  points?: string[]
  groups?: ResumeGroup[]
}

const EN_RESUME: { title: string; entries: ResumeEntry[] } = {
  title: 'Résumé',
  entries: [
    {
      period: '2019 – 2020',
      place: 'Histopedia',
      role: 'First-Year MBBS Origin Project',
      points: [
        'Started building digital tools in my very first year of medical school, creating Histopedia to make histology and medical concepts visual and approachable for peers.',
      ],
      groups: [
        {
          heading: '@thelongcoat_india',
          sub: 'Instagram',
          link: 'https://www.instagram.com/thelongcoat_india/',
        },
      ],
    },
    {
      period: '2024 – Present',
      place: 'Roundabout',
      role: 'NEET PG & INI-CET Counselling Platform',
      points: [
        'Built and manage Roundabout (roundabout-punjab.vercel.app) under @thelongcoat_india, mapping All India, DNB, INI-CET, and Punjab closing ranks into a clean, searchable counselling tool.',
      ],
      groups: [
        {
          heading: 'roundabout-punjab.vercel.app',
          sub: 'Web App',
          link: 'https://roundabout-punjab.vercel.app/',
        },
      ],
    },
    {
      period: '2025 – Present',
      place: 'Aura.',
      role: '24×7 AI WhatsApp Receptionist for Clinics',
      points: [
        'Designed and built Aura. (auraclinicbot.netlify.app), an automated WhatsApp and Telegram clinic receptionist that handles patient queries and appointment workflows around the clock.',
      ],
      groups: [
        {
          heading: 'auraclinicbot.netlify.app',
          sub: 'AI Clinic Receptionist',
          link: 'https://auraclinicbot.netlify.app/',
        },
      ],
    },
    {
      period: '2025 – Present',
      place: 'lumi',
      role: 'Mobile-First Prescription Cross-Check App',
      points: [
        'Created lumi (lumi-med.vercel.app) — "let\'s shed some light on your meds" — helping everyday patients cross-check multi-specialist prescriptions for salt overlaps and drug interactions.',
      ],
      groups: [
        {
          heading: 'lumi-med.vercel.app',
          sub: 'HealthTech · Mobile Web',
          link: 'https://lumi-med.vercel.app/',
        },
      ],
    },
    {
      period: '2024 – Present',
      place: 'Dr. Shubham Kumar',
      role: 'MBBS · Incoming Surgery Resident',
      points: [
        'Completed MBBS (2024) and clinical internship (2025), worked as a non-PG resident, and preparing to begin residency — bridging clinical practice with thoughtful software design.',
      ],
      groups: SOCIAL_LINKS.length ? [{ links: SOCIAL_LINKS }] : undefined,
    },
  ],
}

// Keep exact 1:1 count and order with FOCUS_POINTS (camera stops focus-1..focus-5).
const RESUME: Record<'en' | 'zh', { title: string; entries: ResumeEntry[] }> = {
  en: EN_RESUME,
  zh: EN_RESUME,
}

const POINT_ORDER = FOCUS_POINTS

const EASE = [0.22, 1, 0.36, 1]
const containerV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
}
const itemV = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
}

function Group({ group }: { group: ResumeGroup }) {
  const heading = group.link ? (
    <a className="about-link" href={group.link} target="_blank" rel="noopener noreferrer">
      {group.heading}
    </a>
  ) : (
    <span>{group.heading}</span>
  )

  return (
    <motion.div className="tl-group" variants={itemV}>
      {(group.logoImg || group.heading || group.sub) && (
        <div className="tl-group-head">
          {group.logoImg && (
            <span className="tl-group-logo">
              <img src={group.logoImg} alt={group.heading || ''} loading="lazy" />
            </span>
          )}
          {group.heading && heading}
          {group.sub && <span className="tl-group-sub">{group.sub}</span>}
        </div>
      )}
      {group.items && (
        <ul className="tl-points">
          {group.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      )}
      {group.links && (
        <div className="tl-logos">
          {group.links.map((l) => {
            const Icon = SOCIAL_ICONS[l.id as keyof typeof SOCIAL_ICONS]
            return (
              <a
                key={l.id}
                className="tl-logo"
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={l.label}
                title={l.label}
              >
                <Icon />
              </a>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

function Entry({ entry, index }: { entry: ResumeEntry; index: number }) {
  return (
    <motion.div
      className="tl-entry"
      data-point={POINT_ORDER[index]}
      variants={containerV}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-12% 0px -12% 0px' }}
    >
      <motion.span className="tl-dot" variants={itemV} aria-hidden="true" />
      <div className="tl-body">
        <motion.div className="tl-period" variants={itemV}>
          {entry.period}
        </motion.div>
        <motion.div className="tl-head" variants={itemV}>
          {entry.logo && (
            <span className="tl-logo-chip">
              <img src={entry.logo.src} alt={entry.logo.alt} loading="lazy" />
            </span>
          )}
          <h3 className="tl-place">{entry.place}</h3>
        </motion.div>
        {entry.role && (
          <motion.div className="tl-role" variants={itemV}>
            {entry.role}
          </motion.div>
        )}
        {entry.points && (
          <motion.ul className="tl-points" variants={itemV}>
            {entry.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </motion.ul>
        )}
        {entry.groups && entry.groups.map((g, i) => <Group key={i} group={g} />)}
      </div>
    </motion.div>
  )
}

export default function Resume({ lang }: { lang: 'en' | 'zh' }) {
  const data = RESUME[lang]
  return (
    <section className="resume" lang={lang}>
      <motion.h2
        className="resume-title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {data.title}
      </motion.h2>
      <div className="timeline">
        {data.entries.map((e, i) => (
          <Entry key={i} entry={e} index={i} />
        ))}
      </div>
    </section>
  )
}
