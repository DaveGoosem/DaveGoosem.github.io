import Link from './Link'
import siteMetadata from '@/data/siteMetadata'

/** Posts last updated more than this many years ago get the notice automatically. */
export const AGE_NOTICE_YEARS = 3

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000

interface Props {
  date: string
  lastmod?: string
  /** Frontmatter `outdatedNote`: custom wording that replaces the default second sentence. */
  note?: string
  /** Resolved from frontmatter `supersededBy` (a post slug). */
  supersededBy?: { path: string; title: string }
  /** Suppresses the automatic notice: frontmatter `hideAgeNotice`, or `postType: thought-leadership`. */
  hide?: boolean
}

/**
 * Flags older posts so readers arriving from search know the details may have moved on.
 * The age is worked out at build time, so it stays current because the site rebuilds on every deploy.
 */
export default function AgeNotice({ date, lastmod, note, supersededBy, hide }: Props) {
  const updated = new Date(lastmod || date)
  const isOld = Date.now() - updated.getTime() >= AGE_NOTICE_YEARS * MS_PER_YEAR
  // An explicit note or replacement link always shows; hideAgeNotice only suppresses the automatic one
  if (!note && !supersededBy && (hide || !isOld)) return null

  const when = updated.toLocaleDateString(siteMetadata.locale, { year: 'numeric', month: 'long' })

  return (
    <aside
      role="note"
      aria-label="About this post's age"
      className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100"
    >
      <p>
        <span className="font-semibold">
          This post was {lastmod ? 'last updated' : 'published'} in {when}.
        </span>{' '}
        {note ??
          'The technology it covers has likely moved on since, so check the current documentation before relying on the details.'}
      </p>
      {supersededBy && (
        <p className="mt-2">
          There&apos;s a newer take on this topic:{' '}
          <Link
            href={`/${supersededBy.path}`}
            className="font-semibold underline decoration-amber-400 underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
          >
            {supersededBy.title}
          </Link>
        </p>
      )}
    </aside>
  )
}
