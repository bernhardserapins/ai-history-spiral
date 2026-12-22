// The timeline as plain HTML, built from the same data as the 3D view.
// The browser uses it to keep the text version current; tools/build-text.js uses it to write the
// same markup into index.html, so search engines and browsers without JavaScript get the whole story.
(function (root) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = s => s[0].toUpperCase() + s.slice(1);
  // a milestone's sources as a list of [label, url] pairs (data.js allows one pair or several)
  const sources = m => !m.src ? [] : Array.isArray(m.src[0]) ? m.src : [m.src];
  function timelineHTML({ eras, milestones }) {
    return eras.map((e, k) => {
      const ms = milestones.filter(m => m.e === k); if (!ms.length) return '';
      const a = ms[0].y, b = ms[ms.length - 1].y;
      return `<section style="--c:${e.c}">\n<h2>${esc(e.n)} <small>${a === b ? a : a + '–' + b}</small></h2>\n` + ms.map(m => {
        const src = sources(m).map(([l, u]) => `<a href="${esc(u)}" rel="noopener">${esc(l)}</a>`).join(' · ');
        return `<article id="t${m.y}">\n<h3><b>${m.y}</b> ${esc(cap(m.t))}</h3>\n<p class="hook">${esc(m.h.replace(/\n/g, ' '))}</p>\n<p>${esc(m.d)}</p>\n<p class="more">${esc(m.more)}</p>\n${m.hu ? `<blockquote>${esc(m.hu)}</blockquote>\n` : ''}` +
          (src ? `<p class="src">${sources(m).length > 1 ? 'Sources' : 'Source'}: ${src}</p>\n` : '') + '</article>';
      }).join('\n') + '\n</section>';
    }).join('\n');
  }
  root.AI_TEXT = { timelineHTML, sources };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AI_TEXT;
})(typeof window !== 'undefined' ? window : globalThis);
