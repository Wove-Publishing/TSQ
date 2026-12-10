// TSQ brand colours, aligned with public/assets/css/screen.css.
const colors=Object.freeze({
  paper:'#f5f1e7',ink:'#142b3b',muted:'#56616a',line:'#c9c7bd',
  accent:'#142b3b',panel:'#e9e6dc',shelf:'#b0bec1'
});
const darkColors=Object.freeze({
  paper:'#101419',ink:'#f1eee7',muted:'#a8afb5',line:'#343c45',
  accent:'#b0bec1',panel:'#171d23',shelf:'#26313a'
});
function readerHTML(html,palette=colors){
  return html.replace(/__TSQ_(PAPER|INK|MUTED|ACCENT)__/g,(_,name)=>palette[name.toLowerCase()]);
}
module.exports={colors,darkColors,readerHTML};
