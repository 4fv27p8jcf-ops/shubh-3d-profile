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
interface ResumeTrackItem {
  year: string
  label: string
}
interface ResumeEntry {
  period: string
  place: string
  role?: string
  logo?: { src: string; alt: string }
  points?: string[]
  tracks?: {
    primaryTitle: string
    primary: ResumeTrackItem[]
    secondaryTitle: string
    secondary: ResumeTrackItem[]
  }
  groups?: ResumeGroup[]
}

const EN_RESUME: { title: string; entries: ResumeEntry[] } = {
  title: 'Résumé',
  entries: [
    {
      period: '2020 – 2022 · Still Live',
      place: 'Histopedia',
      role: 'Founder · Medical Visual Reference (1.2M+ Impressions)',
      points: [
        'Built in 2020 during MBBS to turn histology and core medical concepts into clean, searchable visual notes. Stopped updating in 2022, yet it remains live and still draws 31k+ Pinterest impressions today—crossing 1.2M lifetime impressions.',
      ],
      groups: [
        {
          heading: 'histopedia19.blogspot.com',
          sub: 'Live Site',
          link: 'https://histopedia19.blogspot.com/',
        },
        {
          heading: 'Pinterest',
          sub: '31k+ Active',
          link: 'https://pin.it/4spGSp0dG',
        },
      ],
    },
    {
      period: '2026 – Present',
      place: 'Roundabout',
      role: 'Founder · In-House Data Engine (1M+ Entries)',
      points: [
        'Built Roundabout on a custom in-house data engine capable of processing 1M+ entries, turning massive NEET PG, INI-CET, DNB, and Punjab allotment datasets into a fast, searchable counselling and closing-rank platform.',
      ],
      groups: [
        {
          heading: 'roundabout-punjab.vercel.app',
          sub: 'Live Site',
          link: 'https://roundabout-punjab.vercel.app/',
        },
        {
          heading: '@roundabout.med',
          sub: 'Instagram',
          link: 'https://www.instagram.com/roundabout.med/',
        },
      ],
    },
    {
      period: '2026 – Present · Active Build',
      place: 'Aura.',
      role: 'Independent Project · AI Clinic Receptionist',
      points: [
        'A lightweight 24×7 WhatsApp and Telegram receptionist for clinics—handling patient inquiries, slot booking, and live Google Sheet OPD token sync without forcing clinics onto new software. Continuously iterating on flows and clinic edge cases.',
      ],
      groups: [
        {
          heading: 'auraclinicbot.netlify.app',
          sub: 'Live Site',
          link: 'https://auraclinicbot.netlify.app/',
        },
        {
          heading: '@aura_cliniks',
          sub: 'Instagram',
          link: 'https://www.instagram.com/aura_cliniks/',
        },
      ],
    },
    {
      period: '2026 – Present · Active Build',
      place: 'lumi',
      role: 'Independent Project · Prescription Cross-Check',
      points: [
        '"Let\'s shed some light on your meds." A mobile-first web tool for patients and families juggling multiple specialist prescriptions—flagging salt overlaps and drug-drug interactions into a clean, doctor-ready summary. Actively evolving.',
      ],
      groups: [
        {
          heading: 'lumi-med.vercel.app',
          sub: 'Live Site',
          link: 'https://lumi-med.vercel.app/',
        },
      ],
    },
    {
      period: '2024 – 2027',
      place: 'Dr. Shubham Kumar',
      role: 'MBBS · Incoming Resident · Designer & Builder',
      points: [
        'Bridging frontline clinical practice in Ludhiana with independent product design and engineering.',
      ],
      tracks: {
        primaryTitle: 'Clinical Track',
        primary: [
          { year: '2027 — Present', label: 'PG Residency (Beginning 2027)' },
          { year: '2025 — 2026', label: 'Non-PG Junior Resident (JR) — Private / Charitable Hospital' },
          { year: '2024 — 2025', label: 'Medical Internship (1 Year)' },
          { year: '2019 — 2024', label: 'MBBS — Dayanand Medical College & Hospital, Ludhiana' },
        ],
        secondaryTitle: 'Design & Builder Track',
        secondary: [
          { year: 'NUMCon', label: 'Conference Design & Leadership' },
          { year: 'Sanjha', label: 'Sanjha Foundation' },
          { year: 'Builds', label: 'Histopedia · Roundabout · Aura. · lumi' },
        ],
      },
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
        {entry.tracks && (
          <motion.div className="tl-dual-tracks" variants={itemV}>
            <div className="tl-track tl-track-primary">
              <div className="tl-track-title">{entry.tracks.primaryTitle}</div>
              <ol className="tl-track-list">
                {entry.tracks.primary.map((t) => (
                  <li key={t.year + t.label}>
                    <span className="tl-track-year">{t.year}</span>
                    <span className="tl-track-label">{t.label}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="tl-track tl-track-secondary">
              <div className="tl-track-title">{entry.tracks.secondaryTitle}</div>
              <ul className="tl-track-list">
                {entry.tracks.secondary.map((t) => (
                  <li key={t.year + t.label}>
                    <span className="tl-track-year">{t.year}</span>
                    <span className="tl-track-label">{t.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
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
