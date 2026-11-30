import 'css/prism.css'
import 'katex/dist/katex.css'

import PageTitle from '@/components/PageTitle'
import { components } from '@/components/MDXComponents'
import { MDXLayoutRenderer } from 'pliny/mdx-components'
import { sortPosts, coreContent, allCoreContent } from 'pliny/utils/contentlayer'
import { allBlogs, allAuthors } from 'contentlayer/generated'
import type { Authors, Blog } from 'contentlayer/generated'
import PostSimple from '@/layouts/PostSimple'
import PostLayout from '@/layouts/PostLayout'
import PostBanner from '@/layouts/PostBanner'
import DaveLayout from '@/layouts/DaveLayout'
import { getRelatedPosts } from '@/components/RelatedPosts'
import { Metadata } from 'next'
import siteMetadata from '@/data/siteMetadata'
import { notFound } from 'next/navigation'
import {
  WEBSITE_ID,
  breadcrumbSchema,
  jsonLdGraph,
  jsonLdScript,
  personRef,
} from 'app/structured-data'

const defaultLayout = 'PostLayout'
const layouts = {
  PostSimple,
  PostLayout,
  PostBanner,
  DaveLayout,
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>
}): Promise<Metadata | undefined> {
  const { slug: slugArray } = await params
  const slug = decodeURI(slugArray.join('/'))
  const post = allBlogs.find((p) => p.slug === slug)
  const authorList = post?.authors || ['default']
  const authorDetails = authorList.map((author) => {
    const authorResults = allAuthors.find((p) => p.slug === author)
    return coreContent(authorResults as Authors)
  })
  if (!post) {
    return
  }

  const publishedAt = new Date(post.date).toISOString()
  const modifiedAt = new Date(post.lastmod || post.date).toISOString()
  const authors = authorDetails.map((author) => author.name)
  // `images: []` in frontmatter is truthy, so check length: an empty list falls back to the banner
  let imageList = [siteMetadata.socialBanner]
  if (typeof post.images === 'string' && post.images) {
    imageList = [post.images]
  } else if (Array.isArray(post.images) && post.images.length > 0) {
    imageList = post.images
  }
  const ogImages = imageList.map((img) => {
    return {
      url: img.includes('http') ? img : siteMetadata.siteUrl + img,
    }
  })
  const canonicalUrl = post.canonicalUrl ?? `${siteMetadata.siteUrl}/${post.path}`

  return {
    title: post.title,
    description: post.summary,
    openGraph: {
      title: post.title,
      description: post.summary,
      siteName: siteMetadata.title,
      locale: 'en_US',
      type: 'article',
      publishedTime: publishedAt,
      modifiedTime: modifiedAt,
      url: './',
      images: ogImages,
      authors: authors.length > 0 ? authors : [siteMetadata.author],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.summary,
      images: imageList,
    },
    alternates: {
      canonical: canonicalUrl,
      types: {
        'text/markdown': `/md/${post.path}.md`,
      },
    },
  }
}

export const generateStaticParams = async () => {
  const paths = allBlogs.map((p) => ({ slug: p.slug.split('/') }))

  return paths
}

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug: slugArray } = await params
  const slug = decodeURI(slugArray.join('/'))
  // Filter out drafts in production
  const sortedCoreContents = allCoreContent(sortPosts(allBlogs))
  const postIndex = sortedCoreContents.findIndex((p) => p.slug === slug)
  if (postIndex === -1) {
    return notFound()
  }

  const prev = sortedCoreContents[postIndex + 1]
  const next = sortedCoreContents[postIndex - 1]
  const post = allBlogs.find((p) => p.slug === slug) as Blog
  const authorList = post?.authors || ['default']
  const authorDetails = authorList.map((author) => {
    const authorResults = allAuthors.find((p) => p.slug === author)
    return coreContent(authorResults as Authors)
  })
  const mainContent = coreContent(post)
  const related = getRelatedPosts(mainContent, sortedCoreContents)
  const replacement = post.supersededBy
    ? sortedCoreContents.find((p) => p.slug === post.supersededBy)
    : undefined
  if (post.supersededBy && !replacement) {
    throw new Error(`"${post.slug}" has supersededBy "${post.supersededBy}", which is not a post`)
  }
  const supersededBy = replacement && { path: replacement.path, title: replacement.title }
  const series = post.series
    ? {
        name: post.series,
        parts: sortedCoreContents
          .filter((p) => p.series === post.series)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .map(({ slug, path, title }) => ({ slug, path, title })),
      }
    : undefined
  const minutes = Math.max(1, Math.round(post.readingTime?.minutes ?? 1))
  const jsonLd = jsonLdGraph(
    {
      ...post.structuredData,
      '@context': undefined,
      author:
        authorDetails.length > 1
          ? authorDetails.map((a) => ({ '@type': 'Person', name: a.name }))
          : personRef(),
      isPartOf: { '@id': WEBSITE_ID },
      ...(post.tags?.[0] && { articleSection: post.tags[0] }),
      ...(post.readingTime?.words && { wordCount: post.readingTime.words }),
      timeRequired: `PT${minutes}M`,
    },
    breadcrumbSchema([
      { name: 'Blog', path: 'blog' },
      { name: post.title, path: post.path },
    ])
  )

  const Layout = layouts[post.layout || defaultLayout]

  return (
    <>
      <script {...jsonLdScript(jsonLd)} />
      <Layout
        content={mainContent}
        authorDetails={authorDetails}
        next={next}
        prev={prev}
        related={related}
        supersededBy={supersededBy}
        series={series}
      >
        <MDXLayoutRenderer code={post.body.code} components={components} toc={post.toc} />
      </Layout>
    </>
  )
}
