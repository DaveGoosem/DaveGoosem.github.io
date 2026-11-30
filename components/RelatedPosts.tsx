import type { CoreContent } from 'pliny/utils/contentlayer'
import type { Blog } from 'contentlayer/generated'
import { slug as slugify } from 'github-slugger'
import PostCard from './PostCard'

/**
 * Picks the posts that share the most distinctive tags with `current`.
 * Each shared tag scores 1 / (posts using that tag), so a niche tag like "Storybook"
 * counts for far more than "Sitecore", which almost every post has. Ties go to the newer post.
 * `posts` should already be sorted newest first with drafts removed.
 */
export function getRelatedPosts(
  current: CoreContent<Blog>,
  posts: CoreContent<Blog>[],
  limit = 3
): CoreContent<Blog>[] {
  const tagsOf = (p: CoreContent<Blog>) => new Set((p.tags ?? []).map((t) => slugify(t)))

  const tagFrequency = new Map<string, number>()
  for (const post of posts) {
    for (const tag of tagsOf(post)) tagFrequency.set(tag, (tagFrequency.get(tag) ?? 0) + 1)
  }

  const currentTags = tagsOf(current)
  return posts
    .filter((p) => p.slug !== current.slug)
    .map((post, index) => {
      let score = 0
      for (const tag of tagsOf(post)) {
        if (currentTags.has(tag)) score += 1 / (tagFrequency.get(tag) ?? 1)
      }
      return { post, score, index }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.post)
}

export default function RelatedPosts({ posts }: { posts: CoreContent<Blog>[] }) {
  if (posts.length === 0) return null

  return (
    <section aria-labelledby="related-posts-heading">
      <h2
        id="related-posts-heading"
        className="mb-5 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400"
      >
        Related posts
      </h2>
      <div className="grid gap-4">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} variant="row" maxTags={3} />
        ))}
      </div>
    </section>
  )
}
