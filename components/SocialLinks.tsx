import { Compass, Facebook, Instagram, Mail, Youtube } from 'lucide-react'

const email = 'wildnomadpk@gmail.com'

export function ContactLink() {
  return (
    <a className="contactLink" href={`mailto:${email}`}>
      <Mail size={18} aria-hidden="true" />
      <span className="sr-only">Email </span>
      {email}
    </a>
  )
}

function TikTok() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3v12.5a4.5 4.5 0 1 1-3.4-4.36M14 3c.5 3.4 2.6 5.6 6 6" />
    </svg>
  )
}

// Keep the profile destinations in sync with https://wildnomad.vercel.app/links.
const instagram = process.env.NEXT_PUBLIC_SOCIAL_URL
const profiles = [
  {
    name: 'The app',
    href: 'https://wildnomad.vercel.app',
    Icon: Compass,
  },
  {
    name: 'Instagram',
    href: instagram?.startsWith('https://')
      ? instagram
      : 'https://www.instagram.com/thewildnomad.pk',
    Icon: Instagram,
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/channel/UC-CrmV_Ag0ez73TtdQf5XYQ',
    Icon: Youtube,
  },
  { name: 'TikTok', href: 'https://www.tiktok.com/@thewildnomad.pk', Icon: TikTok },
  { name: 'Facebook', href: 'https://www.facebook.com/wildnomadpk', Icon: Facebook },
]

export default function SocialLinks() {
  return (
    <div className="socialLinks" role="group" aria-label="Social profiles">
      <span className="eyebrow">Follow the rides</span>
      <ul>
        {profiles.map(({ name, href, Icon }) => (
          <li key={name}>
            <a href={href} target="_blank" rel="me noopener noreferrer">
              <Icon aria-hidden="true" />
              {name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
