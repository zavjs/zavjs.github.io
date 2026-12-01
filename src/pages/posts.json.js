import { getCollection } from 'astro:content';

export const prerender = true;

// Drop MDX-only syntax so the body renders cleanly in a plain text consumer
// (e.g. the terminal demo at github.com/zavjs/react-terminal). Keep the
// markdown intact otherwise so headings and code fences still read well.
const stripFrontmatter = (src) => src.replace(/^---\n[\s\S]*?\n---\n?/, '');

const stripMdx = (src) => stripFrontmatter(src)
  // top-level `import ... from "..."` lines
  .replace(/^import\s[^;]+;?\s*$/gm, '')
  // paired html/aside-style blocks: drop the tags, keep inner content
  .replace(/<(aside|figure|details|summary|div|section)\b[^>]*>([\s\S]*?)<\/\1>/g, '$2')
  // self-closing capitalised components (Astro / React) — drop entirely
  .replace(/<[A-Z][\w]*\b[^>]*\/>/g, '')
  // paired capitalised components with children — drop the whole block
  .replace(/<([A-Z][\w]*)\b[^>]*>[\s\S]*?<\/\1>/g, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

// Content layer entries expose the raw markdown body on `.body` for MD and
// MDX. Fall back to `.rendered.html` stripped, as a last resort.
const rawBody = (entry) => {
  if (typeof entry.body === 'string') return entry.body;
  const html = entry.rendered?.html;
  if (typeof html === 'string') return html.replace(/<[^>]+>/g, '');
  return '';
};

export async function GET() {
  const posts = await getCollection('blog');
  const entries = posts.map((p) => ({
    slug: p.id,
    title: p.data.title,
    description: p.data.description ?? '',
    pubDate: p.data.pubDate.toISOString(),
    body: stripMdx(rawBody(p)),
  }));
  entries.sort((a, b) => b.pubDate.localeCompare(a.pubDate));

  return new Response(JSON.stringify(entries, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
