// Match the stable contributor ID first. Older feed snapshots contain only a slug and profile URL.
function normalize(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/ø/g,'o').replace(/ł/g,'l').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/ß/g,'ss')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function authorId(author) {
  if (author.id || author.slug) return author.id || author.slug;
  const path = String(author.url ?? '').split(/[?#]/)[0].split('/').filter(Boolean);
  return path.length && path.includes('contributors') ? path[path.length-1] : '';
}
function resolveAuthor(work, authors) {
  const id = String(work.authorId ?? work.contributor ?? work.author ?? '');
  const exact = authors.find(a => authorId(a) === id && id !== '');
  if (exact) return exact;
  // Do not guess on ambiguous names; use legacy fallback only for unlinked items.
  if (work.authorId) return undefined;
  const key = normalize(id);
  if (!key) return undefined;
  const matches = authors.filter(a => normalize(authorId(a)) === key || normalize(a.name) === key);
  return matches.length === 1 ? matches[0] : undefined;
}
function displayAuthor(work, authors) {
  return resolveAuthor(work, authors)?.name || String(work.author ?? work.authorId ?? '').replace(/-/g,' ');
}
function worksByAuthor(author, works, authors) {
  return works.filter(w => {
    const resolved = resolveAuthor(w, authors);
    return resolved === author || Boolean(resolved && authorId(resolved) && authorId(resolved) === authorId(author));
  });
}
function matchesQuery(query, fields) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  const haystack = normalize(fields.filter(v => v != null).join(' '));
  return tokens.every(token => haystack.includes(token));
}
module.exports = {normalize,authorId,resolveAuthor,displayAuthor,worksByAuthor,matchesQuery};
