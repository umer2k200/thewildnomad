'use client'
import { useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, X } from 'lucide-react'

export const pages = [
  ['Map', '/map'],
  ['Expeditions', '/expeditions'],
  ['My Journey', '/journey'],
  ['Garage', '/garage'],
  ['Stories', '/stories'],
  ['Stats', '/stats'],
  ['Bucket List', '/bucket-list'],
]
export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="The Wild Nomad home">
      <svg width="52" height="36" viewBox="0 0 65 44" fill="currentColor" aria-hidden="true">
        <path d="M0 37 19 12l5 6L38 0l27 37-18-16 4 9-14-19-12 17 4-12-12 19 2-10z" />
        <path d="m21 40 16-22 8 15-8-7-4 7 6 6z" />
      </svg>
      THE WILD NOMAD
    </Link>
  )
}
export default function Nav() {
  const path = usePathname()
  const menu = useRef<HTMLDialogElement>(null)
  const links = pages.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      aria-current={path.startsWith(href) ? 'page' : undefined}
      onClick={() => menu.current?.close()}
    >
      {label}
    </Link>
  ))
  return (
    <header className={'mast ' + (path === '/' ? 'overlay' : '')}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Brand />
      <nav aria-label="Primary">{links.slice(0, 5)}</nav>
      <button
        className="menuBtn"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => menu.current?.showModal()}
      >
        <span />
        <span />
      </button>
      <dialog
        className="menu"
        aria-label="Explore the journal"
        ref={menu}
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close()
        }}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="eyebrow">The Wild Nomad</span>
            <button className="round" aria-label="Close menu" onClick={() => menu.current?.close()}>
              <X />
            </button>
          </div>
          <nav>
            {links.map((link, i) => (
              <div key={i}>
                {link}
                <ArrowUpRight size={22} />
              </div>
            ))}
          </nav>
          <Link href="/" className="textlink" onClick={() => menu.current?.close()}>
            Return to cover
          </Link>
        </div>
      </dialog>
    </header>
  )
}
