// The Concepts page text, adapted from the package's docs/WORKSHOP_GUIDE.md, Parts 1-4 (participant-data/concepts.md).
// "[[fig <caption key> <image>]]" on its own line inserts a real output figure with its caption from captions.md.
// Each "# Part N." becomes a page section with id part-N; each "## N.M title" a heading with id s-N-M.
import markdownIt from "markdown-it";

const slug = (text) => {
  const t = text.replace(/<[^>]+>/g, "");
  const part = /^Part (\d+)\./.exec(t);
  if (part) return `part-${part[1]}`;
  const sec = /^(\d+)\.(\d+) /.exec(t);
  if (sec) return `s-${sec[1]}-${sec[2]}`;
  return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};

export function conceptsGuide(markdown, caption) {
  const md = markdownIt({ html: true });
  let html = md.render(markdown)
    .replace(/<h1>([\s\S]*?)<\/h1>/g, (_, t) => `</section>\n<section id="${slug(t)}" data-section="${slug(t)}"><h2>${t}</h2>`)
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_, t) => `<h3 id="${slug(t)}">${t}</h3>`)
    .replace(/<table>/g, '<div class="tbl"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/<p>\[\[fig (\S+) (\S+)\]\]<\/p>/g, (_, key, img) => {
      const text = caption(key);
      const alt = text.split(". ")[0].replace(/"/g, "&quot;");
      return `<figure class="fig"><a href="assets/participant/${img}" class="zoom"><img src="assets/participant/${img}" alt="${alt}" loading="lazy"></a>` +
        `<figcaption>${text} <span class="src">outputs/${key.split("/")[0]}/figures</span></figcaption></figure>`;
    });
  html = html.replace(/^<\/section>\n/, "") + "</section>";
  if (/\[\[fig/.test(html)) throw new Error("Unresolved figure marker in participant-data/concepts.md");
  const toc = [...html.matchAll(/<section id="(part-\d+)"[^>]*><h2>([^<]+)<\/h2>/g)].map(([, id, t]) => [id, t.replace(/^Part \d+\. /, "")]);
  return { html, toc };
}
