import sharp from 'sharp';
import theme from '../theme.js';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('../../public/assets/images/tsq-icon.png',import.meta.url));
const out=fileURLToPath(new URL('../assets/',import.meta.url));
await mkdir(out,{recursive:true});
await sharp(source).resize(1024,1024,{fit:'contain',background:theme.colors.paper}).flatten({background:theme.colors.paper}).png().toFile(out+'icon.png');
const foreground=await sharp(source).resize(620,620,{fit:'contain',background:'#0000'}).png().toBuffer();
await sharp({create:{width:1024,height:1024,channels:4,background:'#0000'}}).composite([{input:foreground,gravity:'centre'}]).png().toFile(out+'adaptive-icon.png');
await sharp(source).resize(400,400,{fit:'contain',background:'#0000'}).png().toFile(out+'splash.png');

// Bundle the reader locally. No CDN or network dependency for page turns.
import {readFile,writeFile} from 'node:fs/promises';
const readerTemplate=await readFile(new URL('../reader-template.html',import.meta.url),'utf8');
const script=async name=>(await readFile(new URL('../node_modules/'+name,import.meta.url),'utf8')).replace(/<\/script/gi,'<\\/script');
const jszipSource=await script('jszip/dist/jszip.min.js');
const epubSource=await script('epubjs/dist/epub.min.js');
const bundled=readerTemplate.replace('__JSZIP__',()=>jszipSource).replace('__EPUBJS__',()=>epubSource);
await writeFile(out+'epub-reader.js','module.exports = '+JSON.stringify(bundled)+';\n');
