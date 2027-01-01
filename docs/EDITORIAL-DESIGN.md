# TSQ editorial design standards

The Scandinavian Quarterly should feel like a deliberately edited literary magazine, not a generic product landing page. Typography, proportion and the work itself carry the design.

## Page composition

* Do not repeat the combination of a tiny tracked uppercase label, an oversized serif title, an italic subtitle and an explanatory paragraph. In particular, do not add a label that simply restates the page title or the magazine name.
* Write one clear headline, followed by context only when that context is useful. Avoid repeating a description in a subtitle and again in a paragraph.
* Vary composition by purpose. The homepage can lead with photography and current editorial work. Issue pages should lead with their covers and contents. Contributor pages should put the contributor's name and work first. Submission pages should put practical status and instructions first.
* Let simple informational pages be simple. There is no need to manufacture a hero section for every route.
* Use spacing to distinguish sections. Do not add ornamental rules, dividers, badges or cards to fill space.

## Type and metadata

* Use Times New Roman across the entire website, including navigation, labels, buttons, forms, headings, lists, and the footer; keep the existing image-based masthead and artwork. Work-page reading text: 18px on desktop, 17px on small screens, 1.55 line height for prose and verse. Prose uses first-line indentation for consecutive ordinary paragraphs; poetry keeps its existing lineation, stanzas and author-specific alignment, without added paragraph indentation. Mark section labels as actual Markdown headings so they have extra space above and a smaller gap below; do not write them as bold hard-break lines in a prose paragraph.
* Work pages have a compact metadata and cross-genre reading sidebar, with X, Facebook, email, copy-link and print controls. On narrow screens the share controls sit above the work and the sidebar follows it. Keep related entries public, exclude the current work, and include a mix of genres.
* Keep secondary headings proportionate to their content. Most informational page titles do not need display scale.
* Labels are for meaningful metadata, such as genre, language, date or issue status. Render these in natural sentence case without exaggerated letter spacing. Navigation and masthead conventions can use capitals when warranted.
* Keep bylines, genres and dates close to article titles rather than floating a separate eyebrow label above every heading.
* Italics are for actual emphasis, titles and quotations, not a mandatory decorative subtitle.

## Colour and accessibility

* Primary ink and brand blue: `#142b3b`. Light paper: `#f5f1e7`. Keep the site's established muted secondary colours restrained. Do not introduce green as a brand accent.
* Maintain the existing light and dark modes. Use CSS variables for surfaces, body text and controls instead of hardcoded light mode colours.
* Preserve readable contrast, keyboard focus, semantic heading order, form labels and link clarity.
* Check layouts on a narrow phone and a wide desktop. Avoid horizontal overflow, particularly for forms and long literary titles.

## Newsletter

The footer subscription block is called **Letters from the North**. Give it one heading and a concise invitation, followed by a simple, accessible Brevo form. Do not reintroduce a redundant magazine label or a decorative italic line explaining that it is a newsletter.

When introducing new sections, ask whether each label, rule or line of text adds information or merely repeats the visual template. Keep only the former.

## Editorial homepage (January 2027)
Lead with one selected published work and an editorially credited image if available. The homepage-only compact masthead gives direct access to genres, languages, issues and support. Its weekly column highlights the latest poem, story and visual work; the latest-writing row excludes the lead and weekly pieces and prefers distinct contributors. Issue, submission, calendar and newsletter links remain available below. Do not duplicate the mission statement as a large introductory hero.
