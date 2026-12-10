import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,View} from 'react-native';
import {WebView} from 'react-native-webview';
import * as FS from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import JSZip from 'jszip';
import {buildIssueEpub,issueWorks,safeImageURL} from './issue-content';
import {displayAuthor} from './author-search';
import {colors,readerHTML} from './theme';
const HTML=require('./assets/epub-reader');
const CHUNK=96*1024;
function hash(value){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16);}
async function validateEpub(base64){
 const zip=await JSZip.loadAsync(base64,{base64:true});
 const mime=zip.file('mimetype'),container=zip.file('META-INF/container.xml');
 if(!mime||!container||(await mime.async('string')).trim()!=='application/epub+zip')throw Error('The downloaded file is not a valid EPUB.');
 return base64;
}
async function getBook(issue,works,authors){
 if(!issue.published)throw Error('This issue is forthcoming.');
 const eligible=issueWorks(issue,works);
 const version=hash(JSON.stringify([issue.id,issue.epubUrl,issue.publishDate,issue.cover,issue.description,eligible]));
 const name=String(issue.id).replace(/[^a-zA-Z0-9_-]/g,'_');
 const uri=FS.documentDirectory+'tsq-issue-'+name+'-'+version+'.epub';
 try{const cached=await FS.readAsStringAsync(uri,{encoding:FS.EncodingType.Base64});return {encoded:await validateEpub(cached),version};}catch{}
 let encoded;
 if(issue.epubUrl){
   const url=safeImageURL(issue.epubUrl);
   if(!/\.epub(?:[?#]|$)/i.test(url))throw Error('Issue edition must be an EPUB file.');
   const temp=uri+'.download';
   try{
     const result=await FS.downloadAsync(url,temp);
     if(result.status<200||result.status>=300)throw Error('The EPUB edition could not be downloaded.');
     encoded=await validateEpub(await FS.readAsStringAsync(temp,{encoding:FS.EncodingType.Base64}));
   }finally{await FS.deleteAsync(temp,{idempotent:true}).catch(()=>{});}
 }else{
   encoded=await buildIssueEpub(issue,works,async url=>{
     const response=await fetch(url);
     if(!response.ok)throw Error('An issue image could not be downloaded.');
     return new Uint8Array(await response.arrayBuffer());
   },work=>displayAuthor(work,authors));
 }
 await FS.writeAsStringAsync(uri,encoded,{encoding:FS.EncodingType.Base64}).catch(()=>{});
 return {encoded,version};
}
export default function IssueReader({issue,works,authors,onClose,saved,onSave,palette=colors}){
 const ref=useRef(null);
 const [book,setBook]=useState(null),[error,setError]=useState(''),[opened,setOpened]=useState(false),[page,setPage]=useState(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
   let active=true;
   setBook(null);setError('');setOpened(false);setPage(null);
   (async()=>{
     try{
       const result=await getBook(issue,works,authors);
       const key='tsq-epub-progress:'+issue.id+':'+result.version;
       const location=await AsyncStorage.getItem(key).catch(()=>null);
       if(active)setBook({...result,key,location});
     }catch(e){if(active)setError(e.message||'Unable to open issue.');}
   })();
   return ()=>{active=false;};
 },[issue.id,attempt]);
 const source=useMemo(()=>({html:readerHTML(HTML,palette),baseUrl:'https://tsq-reader.invalid/'}),[palette]);
 const s=useMemo(()=>styles(palette),[palette]);
 const send=(code)=>ref.current?.injectJavaScript(code+';true;');
 const message=event=>{
   let m;try{m=JSON.parse(event.nativeEvent.data);}catch{return;}
   if(m.type==='need'&&book){
     const n=Number(m.offset);
     if(!Number.isInteger(n)||n<0||n>Math.ceil(book.encoded.length/CHUNK))return;
     const offset=n*CHUNK,chunk=book.encoded.slice(offset,offset+CHUNK),last=offset+CHUNK>=book.encoded.length;
     send('window.appendEpubChunk('+JSON.stringify(chunk)+','+last+','+JSON.stringify(book.location)+')');
   }
   if(m.type==='opened')setOpened(true);
   if(m.type==='error')setError(m.message||'Unable to open issue.');
   if(m.type==='location'){
     setPage(m);
     if(typeof m.cfi==='string'&&m.cfi.length<5000)AsyncStorage.setItem(book.key,m.cfi).catch(()=>{});
   }
 };
 const button=(label,press,disabled=false)=><Pressable accessibilityRole="button" disabled={disabled} onPress={press} style={[s.button,disabled&&{opacity:.35}]}><Text style={s.buttonText}>{label}</Text></Pressable>;
 return <View style={s.root}>
   <View style={s.top}>{button('Close',onClose)}<Text numberOfLines={1} style={s.title}>{issue.title}</Text>{button(saved?'✓ Saved':'＋ Save',onSave)}</View>
   {error?<View style={s.center}><Text style={s.error}>Unable to open the issue.</Text><Text style={s.error}>{error}</Text>{button('Try again',()=>setAttempt(x=>x+1))}</View>:!book?<View style={s.center}><ActivityIndicator color={palette.accent}/><Text style={s.error}>Preparing your edition…</Text></View>:<WebView key={attempt} ref={ref} source={source} style={s.web} originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false} allowFileAccess={false} allowUniversalAccessFromFileURLs={false} mixedContentMode="never" onMessage={message} onError={()=>setError('The EPUB reader could not start.')} onShouldStartLoadWithRequest={request=>/^(https:\/\/tsq-reader\.invalid\/|about:|blob:|data:)/.test(request.url)}/>}
   <View style={s.bottom}>{button('‹ Previous',()=>send('window.turnPage(-1)'),!opened||!!error||page?.atStart===true)}<Text style={s.page}>{page?.page&&page?.total?'Page '+page.page+' / '+page.total:'Swipe to turn pages'}</Text>{button('Next ›',()=>send('window.turnPage(1)'),!opened||!!error||page?.atEnd===true)}</View>
 </View>;
}
const styles=p=>StyleSheet.create({root:{flex:1,backgroundColor:p.paper},top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,padding:11,borderBottomWidth:1,borderColor:p.line},title:{flex:1,textAlign:'center',fontFamily:'serif',fontSize:18,color:p.ink},web:{flex:1,backgroundColor:p.paper},bottom:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:10,borderTopWidth:1,borderColor:p.line,gap:6},button:{paddingHorizontal:10,paddingVertical:12,borderRadius:4,borderWidth:1,borderColor:p.line},buttonText:{color:p.accent,fontSize:13,fontWeight:'600'},page:{flex:1,textAlign:'center',color:p.muted,fontSize:11},center:{flex:1,alignItems:'center',justifyContent:'center',gap:14,padding:24},error:{fontFamily:'serif',fontSize:17,color:p.ink,textAlign:'center'}});
