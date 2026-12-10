// Public, eligible issue contents only. Stable identifiers survive the redesign.
const JSZip = require('jszip');
const MarkdownIt = require('markdown-it');
const {colors} = require('./theme');
const md = new MarkdownIt({html:false,xhtmlOut:true,linkify:false,typographer:false,breaks:false});
const verse = new MarkdownIt({html:false,xhtmlOut:true,breaks:true,typographer:false});
const xml = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const randomPool = works => works.filter(w=>['poetry','fiction'].includes(w.category)&&!!w.body?.trim());
function chooseRandom(works,previous,random=Math.random) {
  const pool = randomPool(works);
  const candidates = pool.length>1 ? pool.filter(w=>w.id!==previous) : pool;
  return candidates[Math.floor(random()*candidates.length)] ?? null;
}
function issueWorks(issue,works) {
  if(!issue?.published) return [];
  return works.filter(w=>w.compilationEligible===true && w.previouslyPublished!==true && (w.issue===issue.id || w.issue===issue.slug))
    .sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.id).localeCompare(String(b.id)));
}
function safeImageURL(path) {
  const url = new URL(path,'https://www.thescandinavianquarterly.com/');
  if(url.protocol!=='https:' || !['www.thescandinavianquarterly.com','thescandinavianquarterly.com'].includes(url.hostname)) throw Error('Issue images must be hosted on the TSQ website.');
  return url.href;
}
const XHTML = (title,body,lang='en') => '<?xml version="1.0" encoding="UTF-8"?>' +
  '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="'+xml(lang)+'" lang="'+xml(lang)+'"><head><title>'+xml(title)+'</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>'+body+'</body></html>';
const css = 'body{font-family:serif;line-height:1.55;color:'+colors.ink+';}h1{font-size:1.65em;font-weight:normal;line-height:1.2;}h2{font-size:1.25em;}p{margin:0 0 1em;}img{max-width:100%;max-height:80vh;object-fit:contain;}figure{margin:1em 0;}blockquote{margin:1em 1.2em;} .byline{font-size:.85em;color:'+colors.muted+';margin-bottom:1.8em;} .verse p{white-space:pre-wrap;} .center{text-align:center;} .cover{text-align:center;} .cover img{width:100%;} a{color:inherit;}';
const types = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp'};
async function buildIssueEpub(issue,works,loadAsset,authorName=w=>w.author) {
  const contents=issueWorks(issue,works);
  if(!contents.length) throw Error('This issue does not have approved published contents yet.');
  const zip=new JSZip();
  zip.file('mimetype','application/epub+zip',{compression:'STORE'});
  zip.file('META-INF/container.xml','<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  const manifest=[],spine=[],toc=[],assets=new Map();
  const file=(id,href,media,content,props='')=>{
    manifest.push('<item id="'+id+'" href="'+xml(href)+'" media-type="'+media+'"'+(props?' properties="'+props+'"':'')+'/>');
    zip.file('EPUB/'+href,content);
  };
  async function image(path,cover=false) {
    const uri=safeImageURL(path),key=uri+(cover?'#cover':'');
    if(assets.has(key)) return assets.get(key);
    const ext=uri.split(/[?#]/)[0].split('.').pop().toLowerCase();
    if(!types[ext])throw Error('Unsupported issue image type: '+ext);
    const id='img'+(assets.size+1),href=id+'.'+ext;
    const bytes=await loadAsset(uri);
    file(id,href,types[ext],bytes,cover?'cover-image':'');
    assets.set(key,href);
    return href;
  }
  async function renderText(source,isVerse=false) {
    const parser=isVerse?verse:md,env={},tokens=parser.parse(String(source||''),env);
    async function walk(items){
      for(const token of items){
        if(token.type==='image'){const href=await image(token.attrGet('src'));token.attrSet('src',href);}
        if(token.children)await walk(token.children);
      }
    }
    await walk(tokens);
    return parser.renderer.render(tokens,parser.options,env);
  }
  function chapter(id,title,body,lang='en'){
    const href=id+'.xhtml';
    file(id,href,'application/xhtml+xml',XHTML(title,body,lang));
    spine.push('<itemref idref="'+id+'"/>');toc.push('<li><a href="'+href+'">'+xml(title)+'</a></li>');
  }
  file('style','style.css','text/css',css);
  const cover=issue.cover?await image(issue.cover,true):null;
  chapter('cover',issue.title,'<div class="cover">'+(cover?'<img src="'+cover+'" alt="'+xml(issue.title)+' cover"/>':'<h1>The Scandinavian Quarterly</h1><h2>'+xml(issue.title)+'</h2>')+'</div>');
  chapter('intro','About this issue','<h1>'+xml(issue.title)+'</h1><p>'+xml(issue.description)+'</p>');
  for(const [index,w] of contents.entries()){
    const lang=w.language&&w.language!=='other'?w.language:'und';
    const isVerse=w.category==='poetry';
    let body='<h1>'+xml(w.title)+'</h1><p class="byline">'+xml(authorName(w))+'</p>';
    if(w.image)body+='<figure><img src="'+await image(w.image)+'" alt="'+xml(w.imageAlt||w.title)+'"/></figure>';
    body+='<div class="'+(isVerse?'verse ':'')+(w.poetryAlignment==='center'?'center':'')+'">'+await renderText(w.body,isVerse)+'</div>';
    if(w.englishSummary)body+='<h2>About this work</h2><p>'+xml(w.englishSummary)+'</p>';
    if(w.translation)body+='<h2>'+xml(w.englishTitle||'English translation')+'</h2><div class="'+(isVerse?'verse':'')+'" xml:lang="en">'+await renderText(w.translation,isVerse)+'</div>'+(w.translator?'<p class="byline">Translated by '+xml(w.translator)+'</p>':'');
    chapter('work'+(index+1),w.title,body,lang);
  }
  file('nav','nav.xhtml','application/xhtml+xml',XHTML('Contents','<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>'+toc.join('')+'</ol></nav>'),'nav');
  const stamp=new Date(issue.publishDate||'2027-01-01').toISOString().replace(/\.\d{3}Z$/,'Z');
  zip.file('EPUB/package.opf','<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:tsq:issue:'+xml(issue.id)+'</dc:identifier><dc:title>'+xml(issue.title)+'</dc:title><dc:language>en</dc:language><dc:publisher>Wove Publishing AB</dc:publisher><meta property="dcterms:modified">'+stamp+'</meta></metadata><manifest>'+manifest.join('')+'</manifest><spine><itemref idref="cover"/><itemref idref="nav"/>'+spine.slice(1).join('')+'</spine></package>');
  return zip.generateAsync({type:'base64',compression:'DEFLATE',streamFiles:false});
}
module.exports={randomPool,chooseRandom,issueWorks,buildIssueEpub,safeImageURL};
