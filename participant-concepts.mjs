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

// Five-page site: the concept note cut into its numbered sections ("## N.M title"), so that each page shows the
// sections it needs. Returns { "2-4": { title, html }, ... } with headings as <h3 id="s-2-4">.
// Teaching images from participant-data/images.json, by name ("a b c"); two or more sit side by side.
// Used by [[img a b]] in concepts.md and by the "teach" filter in the page templates.
export function teachingImages(images) {
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  // A single image is never shown wider than its own pixels (or its "max"); images side by side share one
  // height (each figure grows in proportion to its aspect ratio), so nothing is cropped or stretched.
  const picture = (name, row) => {
    const m = images[name];
    if (!m) throw new Error("No entry in images.json for " + name);
    // Single images: one consistent thumbnail box, at most 320 px wide and 220 px tall (click to enlarge), never wider than the image itself.
    const width = Math.min(m.w, m.max ?? m.w, 320, Math.round(220 * m.w / m.h));
    const side = !row && width < 400;   // small images: caption beside the picture, not squeezed under it
    const style = row ? `flex-grow:${(m.w / m.h).toFixed(3)};--w:${m.w}px` : side ? `--side:${width}px` : `max-width:${width}px`;
    return `<figure class="fig${side ? " fig-side" : ""}" style="${style}"><a href="assets/participant/${m.img}" class="zoom"><img src="assets/participant/${m.img}" alt="${esc(m.alt)}" width="${m.w}" height="${m.h}" loading="lazy"></a>` +
      `<figcaption>${esc(m.caption)} <span class="src">Source: ${esc(m.credit)}</span></figcaption></figure>`;
  };
  return (names) => {
    const list = names.trim().split(/\s+/);
    if (list.length === 1) return picture(list[0], false);
    // Side by side: images at most 150 px tall, so the row is no wider than that height allows.
    const ratio = list.reduce((sum, n) => sum + (images[n] ? images[n].w / images[n].h : 1), 0);
    return `<div class="fig-row" style="max-width:min(var(--wide), ${Math.round(150 * ratio + 16 * (list.length - 1))}px)">${list.map((n) => picture(n, true)).join("")}</div>`;
  };
}

export function conceptSections(markdown, caption, pictures = () => { throw new Error("No teaching images"); }) {
  const md = markdownIt({ html: true });
  const figure = (key, img) => {
    const text = caption(key);
    const alt = text.split(". ")[0].replace(/"/g, "&quot;");
    return `<figure class="fig"><a href="assets/participant/${img}" class="zoom"><img src="assets/participant/${img}" alt="${alt}" loading="lazy"></a>` +
      `<figcaption>${text} <span class="src">outputs/${key.split("/")[0]}/figures</span></figcaption></figure>`;
  };
  const out = {};
  const chunks = markdown.replace(/\r\n/g, "\n").split(/^(?=## \d+\.\d+ )/m).slice(1);
  for (const chunk of chunks) {
    const body = chunk.replace(/^# Part[^\n]*\n/m, "");
    const [, a, b, title] = /^## (\d+)\.(\d+) (.+)$/m.exec(body);
    let html = md.render(body.replace(/^## .+$/m, "").replace(/\n# Part[\s\S]*$/, "\n"))
      .replace(/<table>/g, '<div class="tbl"><table>').replace(/<\/table>/g, "</table></div>")
      .replace(/<p>\[\[fig (\S+) (\S+)\]\]<\/p>/g, (_, key, img) => figure(key, img))
      .replace(/<p>\[\[img ([^\]]+)\]\]<\/p>/g, (_, names) => pictures(names));
    if (/\[\[(fig|img)/.test(html)) throw new Error(`Unresolved figure marker in section ${a}.${b}`);
    out[`${a}-${b}`] = { title: `${a}.${b} ${title}`, html: `<h3 id="s-${a}-${b}">${title}</h3>\n${html}` };
  }
  return out;
}

// Keep links that stay on this page (as #anchors); turn every other link into plain text.
export function onlyHere(html, page) {
  return html.replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, text) => {
    if (href.startsWith("#")) return all;
    const [file, anchor] = href.split("#");
    if (file === page && anchor) return `<a href="#${anchor}">${text}</a>`;
    return text;
  });
}
