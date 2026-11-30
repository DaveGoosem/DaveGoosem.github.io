import Link from './Link'

export interface SeriesPart {
  slug: string
  path: string
  title: string
}

interface Props {
  name: string
  /** Every post in the series, oldest first. */
  parts: SeriesPart[]
  currentSlug: string
}

/** "Part 2 of 3" box listing every post that shares the current post's `series` frontmatter. */
export default function SeriesNav({ name, parts, currentSlug }: Props) {
  if (parts.length < 2) return null
  const current = parts.findIndex((p) => p.slug === currentSlug) + 1

  return (
    <nav
      aria-label={`Series: ${name}`}
      className="mb-8 rounded-2xl border border-primary-200 bg-primary-50/60 p-5 dark:border-primary-500/30 dark:bg-primary-500/10"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary-700 dark:text-primary-300">
        Part {current} of {parts.length} &middot; {name}
      </p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-gray-700 marker:text-gray-400 dark:text-gray-300">
        {parts.map((part) => (
          <li key={part.slug}>
            {part.slug === currentSlug ? (
              <span aria-current="page" className="font-semibold text-gray-900 dark:text-gray-100">
                {part.title} <span className="font-normal text-gray-500">(this post)</span>
              </span>
            ) : (
              <Link
                href={`/${part.path}`}
                className="font-medium text-primary-600 hover:text-primary-500 hover:underline dark:text-primary-400 dark:hover:text-primary-300"
              >
                {part.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
