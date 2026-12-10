const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {colors,darkColors,readerHTML}=require('../theme');
const luminance=hex=>{
  const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
  return 0.2126*r+0.7152*g+0.0722*b;
};
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
test('mobile palettes use TSQ website colours and accessible text contrast',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../../public/assets/css/screen.css'),'utf8');
  assert.match(css,/--ink:\s*#142b3b/);
  assert.equal(colors.accent,'#142b3b');
  assert.equal(darkColors.accent,'#b0bec1');
  for(const p of [colors,darkColors]){
    for(const key of ['ink','muted','accent'])assert.ok(contrast(p[key],p.paper)>=4.5,key+' on paper');
    assert.ok(contrast(p.ink,p.panel)>=4.5,'ink on panel');
  }
});
test('EPUB reader receives the same light and dark palettes',()=>{
  const template=fs.readFileSync(path.join(__dirname,'../reader-template.html'),'utf8');
  for(const p of [colors,darkColors]){
    const html=readerHTML(template,p);
    assert.ok(!/__TSQ_/.test(html));
    for(const key of ['paper','ink','muted','accent'])assert.ok(html.includes(p[key]),key);
    assert.ok(html.includes('background:'+p.paper));
  }
});
