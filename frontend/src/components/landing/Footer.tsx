import { RESERVE_SECTION_ID } from '../../features/reserve/ReserveSection'

const YEAR = new Date().getFullYear()

const links = [
  {
    heading: 'Experience',
    items: [
      { label: 'The journey', href: '#journey' },
      { label: 'Explore the station', href: '#station' },
      { label: 'Missions', href: '#missions' },
    ],
  },
  {
    heading: 'Plan',
    items: [
      { label: 'Reserve a seat', href: `#${RESERVE_SECTION_ID}` },
      { label: 'FAQ', href: '#faq' },
      { label: 'Contact us', href: 'mailto:hello@veyra.example' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="border-t border-white/10 px-5 pt-16 pb-10 sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <a href="#top" className="font-display text-2xl font-bold tracking-[0.25em]">
            VEYRA
          </a>
          <p className="mt-4 max-w-xs text-sm text-neutral-400">
            Orbital journeys for the curious. Launch, live aboard the station, and come home changed.
          </p>
          <a
            href={`#${RESERVE_SECTION_ID}`}
            className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-medium text-neutral-950 hover:bg-indigo-100"
          >
            Reserve a seat
          </a>
        </div>

        {links.map((group) => (
          <nav key={group.heading} aria-label={group.heading}>
            <h2 className="font-mono text-xs tracking-[0.3em] text-neutral-400 uppercase">{group.heading}</h2>
            <ul className="mt-4 space-y-3">
              {group.items.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-neutral-300 hover:text-white">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto mt-16 flex max-w-6xl flex-col gap-4 border-t border-white/10 pt-8 text-sm text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p>© {YEAR} Veyra Orbital. A concept project.</p>
          <p className="text-xs text-neutral-500">
            Planet sounds: Mercury — ESA/BepiColombo/ISA &amp; MTM, sonification by C. Magnafico (IAPS/INAF), CC BY-SA 3.0
            IGO · Earth — Science@NASA and NASA Goddard Space Flight Center · Mars — NASA/JPL-Caltech · Venus — synthesized.
          </p>
        </div>
        <a href="#top" className="hover:text-white">
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}
