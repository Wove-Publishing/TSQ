const test = require('node:test');
const assert = require('node:assert/strict');
const {normalize,authorId,displayAuthor,worksByAuthor,matchesQuery,resolveAuthor} = require('../author-search.js');
const authors = [
  {name:'Steven Rossi',url:'https://www.thescandinavianquarterly.com/contributors/steven-rossi/'},
  {id:'johanna-eklund',name:'Johanna Eklund'},
  {id:'muller',name:'Jonas V. Müller'}
];
const works = [
  {id:'boy-under-the-lights',author:'steven-rossi'},
  {id:'arvskifte',authorId:'johanna-eklund',author:'Johanna Eklund'},
  {id:'sample',author:'Jonas V. Müller'},
  {id:'unlinked',authorId:'unlinked',author:'Steven Rossi'}
];
test('legacy URL and slug resolve a real TSQ contributor',()=>{
  assert.equal(authorId(authors[0]),'steven-rossi');
  assert.equal(displayAuthor(works[0],authors),'Steven Rossi');
  assert.deepEqual(worksByAuthor(authors[0],works,authors).map(w=>w.id),['boy-under-the-lights']);
});
test('new feed matches the stable ID and excludes unrelated work',()=>{
  assert.equal(resolveAuthor(works[1],authors),authors[1]);
  assert.deepEqual(worksByAuthor(authors[1],works,authors).map(w=>w.id),['arvskifte']);
});
test('name search tolerates hyphens, initials, accents and case',()=>{
  assert.ok(matchesQuery('Steven Rossi',[displayAuthor(works[0],authors),'steven-rossi']));
  assert.ok(matchesQuery('Muller Jonas',[authors[2].name]));
  assert.equal(normalize('JONAS V. MÜLLER'),'jonas v muller');
  assert.equal(resolveAuthor(works[2],authors),authors[2]);
  assert.equal(matchesQuery('nonexistent',[authors[2].name]),false);
});
test('ambiguous legacy names are not linked to the wrong contributor',()=>{
  assert.equal(resolveAuthor({author:'Alex Smith'},[{id:'a',name:'Alex Smith'},{id:'b',name:'Alex Smith'}]),undefined);
});
