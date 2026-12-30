import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { events } from './content/events.schema';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    contributor: z.string(),
    category: z.enum(['poetry', 'fiction', 'essay', 'criticism', 'translation', 'art', 'photography', 'interview']),
    // Languages are assigned explicitly; do not assume older entries were originally English.
    original_language: z.enum(['sv', 'nb', 'nn', 'da', 'fi', 'is', 'fo', 'sme', 'smj', 'sma', 'smn', 'sms', 'kl', 'fit', 'fkv', 'et', 'en', 'tr', 'other']).optional(),
    // Optional language of the text in Work, when different from its source language.
    publication_language: z.enum(['sv', 'nb', 'nn', 'da', 'fi', 'is', 'fo', 'sme', 'smj', 'sma', 'smn', 'sms', 'kl', 'fit', 'fkv', 'et', 'en', 'tr', 'other']).optional(),
    publication_language_detail: z.string().optional(),
    is_translation: z.boolean().default(false),
    // Optional author-specified visual alignment for verse on the website.
    poetry_alignment: z.enum(['left', 'center']).optional(),
    // Opt in for poems whose exact manuscript lineation must not reflow.
    poetry_manuscript: z.boolean().default(false),
    language_detail: z.string().optional(),
    english_title: z.string().optional(),
    english_summary: z.string().optional(),
    english_translation: z.string().optional(),
    swedish_title: z.string().optional(),
    swedish_translation: z.string().optional(),
    translator: z.string().optional(),
    publish_date: z.coerce.date(),
    excerpt: z.string().optional(),
    featured_image: z.string().optional(),
    featured_image_alt: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    previously_published: z.boolean().default(false),
    first_publication_title: z.string().optional(),
    first_publication_url: z.string().optional(),
    // Pages CMS may write unquoted YAML dates; Astro's YAML parser turns them into Date objects.
    // Normalize both YAML dates and quoted date strings to the same YYYY-MM-DD string.
    first_publication_date: z.preprocess(
      (value) => value instanceof Date ? value.toISOString().slice(0, 10) : value,
      z.string().optional()
    ),
    compilation_eligible: z.boolean().default(true),
    nordic_eligibility_exception: z.boolean().default(false),
    eligibility_exception_note: z.string().optional(),
    issue: z.string().optional()
  })
});

const contributors = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/contributors' }),
  schema: z.object({
    name: z.string(),
    slug: z.string(),
    role: z.string().optional(),
    portrait: z.string().optional(),
    location: z.string().optional(),
    short_bio: z.string().optional(),
    website: z.string().optional(),
    instagram: z.string().optional(),
    bluesky: z.string().optional(),
    x: z.string().optional(),
    facebook: z.string().optional(),
    other_social: z.string().optional(),
    books: z.array(z.object({
      title: z.string(),
      publisher: z.string().optional(),
      year: z.string().optional(),
      url: z.string().optional()
    })).default([]),
    other_publications: z.array(z.object({
      title: z.string(),
      publication: z.string().optional(),
      year: z.string().optional(),
      url: z.string()
    })).default([]),
    draft: z.boolean().default(false)
  })
});

const issues = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/issues' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    month: z.enum(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']),
    year: z.number(),
    description: z.string(),
    cover: z.string().optional(),
    // Optional path to the editor-approved EPUB edition.
    epub: z.string().optional(),
    published: z.boolean().default(false),
    publish_date: z.coerce.date().optional()
  })
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    description: z.string().min(1),
    image: z.string().optional(),
    image_alt: z.string().optional(),
    price: z.string().min(1),
    checkout_url: z.string().url().refine(value => value.startsWith('https://'), 'Use a secure HTTPS checkout URL'),
    draft: z.boolean().default(true)
  })
});

export const collections = { work, contributors, issues, events, products };
