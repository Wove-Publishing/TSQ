import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Image,Linking,Modal,Pressable,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FS from 'expo-file-system/legacy';
import Markdown from 'react-native-markdown-display';
import MarkdownIt from 'markdown-it';
import {SvgUri} from 'react-native-svg';
import {displayAuthor} from './author-search';
import {chooseRandom,randomPool,issueWorks} from './issue-content';
import IssueReader from './IssueReader';
import {colors,darkColors} from './theme';
const FEED='https://www.thescandinavianquarterly.com/api/mobile.json';
const EMPTY={work:[],issues:[],authors:[],books:[]};
const FEED_FILE=FS.documentDirectory+'tsq-feed-v2.json';
const SAVED_KEY='tsq-saved-v1';
const CATS={poetry:'Poetry',fiction:'Fiction',essay:'Essay',criticism:'Criticism',translation:'Translation',art:'Art',photography:'Photography',interview:'Interview'};
const LANG={sv:'Swedish',nb:'Norwegian Bokmål',nn:'Norwegian Nynorsk',da:'Danish',fi:'Finnish',is:'Icelandic',fo:'Faroese',sme:'Northern Sámi',smj:'Lule Sámi',sma:'Southern Sámi',smn:'Inari Sámi',sms:'Skolt Sámi',kl:'Greenlandic',fit:'Meänkieli',fkv:'Kven',en:'English',tr:'Turkish',other:'Other'};
const verseParser=new MarkdownIt({breaks:true,html:false,typographer:false});
const proseParser=new MarkdownIt({breaks:false,html:false,typographer:false});
const labelLanguage=w=>w.language==='other'&&w.languageDetail?w.languageDetail:LANG[w.language]||'';
const keyOf=(type,id)=>type+':'+id;
const openURL=url=>{if(typeof url==='string'&&/^https:\/\//i.test(url))Linking.openURL(url).catch(()=>{});};
function normalizeFeed(value){
  if(value?.version!==1||!Array.isArray(value.work)||!Array.isArray(value.issues))throw Error('Invalid feed');
  return {...EMPTY,...value,authors:Array.isArray(value.authors)?value.authors:[],books:Array.isArray(value.books)?value.books:[]};
}
function Action({label,onPress,s,primary=false,disabled=false}){
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.action,primary&&s.primary,disabled&&{opacity:.4}]}><Text style={primary?s.primaryText:s.actionText}>{label}</Text></Pressable>;
}
function Mark({active,onPress,s}){
  return <Pressable accessibilityRole="button" accessibilityLabel={active?'Remove from library':'Save to library'} accessibilityState={{selected:active}} hitSlop={8} onPress={onPress} style={s.mark}><Text style={s.markText}>{active?'✓ Saved':'＋ Save'}</Text></Pressable>;
}
function Cover({item,s}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[item.cover]);
  const svg=/\.svg(?:[?#]|$)/i.test(item.cover||'');
  return <View style={s.cover}>
    {item.cover&&!failed?(svg?<SvgUri uri={item.cover} width="100%" height="100%" onError={()=>setFailed(true)}/>:<Image accessibilityLabel={item.title+' cover'} source={{uri:item.cover}} resizeMode="contain" style={StyleSheet.absoluteFill} onError={()=>setFailed(true)}/>):
    <View style={s.coverPlaceholder}><Text style={s.coverMast}>THE SCANDINAVIAN QUARTERLY</Text><Text style={s.coverTitle}>{item.title}</Text></View>}
  </View>;
}
function WorkText({work,authors,s,p,font=18,translated=false,onTranslation}){
  if(!work)return null;
  const poetry=work.category==='poetry', center=poetry&&work.poetryAlignment==='center';
  const content=translated?work.translation:work.body;
  return <View>
    <Text style={s.kicker}>{[CATS[work.category]||work.category,labelLanguage(work)].filter(Boolean).join(' · ')}</Text>
    <Text style={s.workTitle}>{translated?(work.englishTitle||work.title):work.title}</Text>
    <Text style={s.byline}>{displayAuthor(work,authors)}</Text>
    {work.translation&&<View style={s.inlineActions}><Action s={s} label={translated?'Read original':'English translation'} onPress={onTranslation}/></View>}
    {translated&&work.translator?<Text style={s.meta}>Translated by {work.translator}</Text>:null}
    {work.image&&<Image accessibilityLabel={work.imageAlt||work.title} source={{uri:work.image}} style={s.art} resizeMode="contain"/>}
    <Markdown markdownit={poetry?verseParser:proseParser} style={{body:{fontSize:font,lineHeight:Math.round(font*1.6),fontFamily:'serif',color:p.ink,textAlign:center?'center':'left'},paragraph:{marginTop:0,marginBottom:poetry?10:17},link:{color:p.accent},heading2:{fontSize:font+4,color:p.ink}}} onLinkPress={u=>{openURL(u);return false;}}>{content||''}</Markdown>
    {!translated&&work.englishSummary?<View style={s.summary}><Text style={s.kicker}>About this work</Text><Text style={s.body}>{work.englishSummary}</Text></View>:null}
  </View>;
}
function Main(){
 const [data,setData]=useState(EMPTY),[tab,setTab]=useState('Random'),[saved,setSaved]=useState([]),[ready,setReady]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[randomId,setRandomId]=useState(null),[detail,setDetail]=useState(null),[translated,setTranslated]=useState(false),[font,setFont]=useState(18),[dark,setDark]=useState(false);
 const mounted=useRef(true);
 const p=dark?darkColors:colors,s=useMemo(()=>styles(p),[p]);
 const refresh=async()=>{
   setLoading(true);
   try{
     const response=await fetch(FEED);
     if(!response.ok)throw Error('Feed unavailable');
     const next=normalizeFeed(await response.json());
     if(mounted.current){setData(next);setError('');}
     await FS.writeAsStringAsync(FEED_FILE,JSON.stringify(next)).catch(()=>{});
   }catch(e){if(mounted.current)setError('Could not refresh. Your saved reading is still available.');}
   finally{if(mounted.current)setLoading(false);}
 };
 useEffect(()=>{
   mounted.current=true;
   (async()=>{
     try{
       let cache=null;
       try{cache=await FS.readAsStringAsync(FEED_FILE);}catch{try{cache=await AsyncStorage.getItem('tsq-feed-v1');}catch{}}
       if(cache&&mounted.current){try{setData(normalizeFeed(JSON.parse(cache)));}catch{}}
       const marks=await AsyncStorage.getItem(SAVED_KEY);
       if(marks&&mounted.current){const parsed=JSON.parse(marks);if(Array.isArray(parsed))setSaved(parsed.filter(x=>x?.key&&x?.item));}
     }catch{}
     finally{if(mounted.current){setReady(true);refresh();}}
   })();
   return ()=>{mounted.current=false;};
 },[]);
 useEffect(()=>{if(ready)AsyncStorage.setItem(SAVED_KEY,JSON.stringify(saved)).catch(()=>{});},[saved,ready]);
 const pool=useMemo(()=>randomPool(data.work),[data.work]);
 const randomWork=pool.find(w=>w.id===randomId);
 useEffect(()=>{if(!randomWork&&pool.length){setRandomId(chooseRandom(pool,randomId)?.id??null);setTranslated(false);}},[pool,randomWork,randomId]);
 const nextWork=()=>{setRandomId(chooseRandom(pool,randomId)?.id??null);setTranslated(false);};
 const marked=(type,item)=>saved.some(x=>x.key===keyOf(type,item.id));
 const toggle=(type,item)=>setSaved(old=>old.some(x=>x.key===keyOf(type,item.id))?old.filter(x=>x.key!==keyOf(type,item.id)):[...old,{key:keyOf(type,item.id),type,item}]);
 const show=(type,item)=>{setTranslated(false);setDetail({type,item});};
 const close=()=>{setTranslated(false);setDetail(null);};
 const issueReady=i=>i.published&&(!!i.epubUrl||issueWorks(i,data.work).length>0);
 const issueCard=i=><View key={i.id} style={s.issueCard}><Pressable accessibilityRole="button" accessibilityLabel={i.title+(i.published?', issue':', forthcoming')} onPress={()=>show('issue',i)}><Cover item={i} s={s}/><Text style={s.issueTitle}>{i.title}</Text><Text style={s.meta}>{issueReady(i)?'Read issue':i.published?'Edition pending':'Forthcoming'}</Text></Pressable></View>;
 const libraryRows=saved.map(x=>({...x,item:(x.type==='work'?data.work:x.type==='issue'?data.issues:data.books).find(y=>y.id===x.item.id)||x.item}));
 const mark=(type,item)=><Mark active={marked(type,item)} onPress={()=>toggle(type,item)} s={s}/>;
 return <SafeAreaView style={s.root}><StatusBar barStyle={dark?'light-content':'dark-content'}/>
   <View style={s.mast}><Text style={s.mastSmall}>THE SCANDINAVIAN</Text><Text style={s.mastTitle}>QUARTERLY</Text></View>
   <ScrollView key={tab==='Random'?'random:'+randomId:tab} style={{flex:1}} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={p.accent}/>}>
     {error?<Text style={s.meta}>{error}</Text>:null}
     {tab==='Random'&&<><Text style={s.pageTitle}>Random</Text>
       {randomWork?<><View style={s.topActions}><Action label="Another" primary s={s} onPress={nextWork} disabled={pool.length<2}/>{mark('work',randomWork)}</View><View style={s.rule}/><WorkText work={randomWork} authors={data.authors} s={s} p={p} font={font} translated={translated} onTranslation={()=>setTranslated(x=>!x)}/><View style={s.rule}/><View style={s.topActions}><Action label="Read another" primary s={s} onPress={nextWork} disabled={pool.length<2}/>{mark('work',randomWork)}</View></>:loading?<ActivityIndicator color={p.accent}/>:<Text style={s.body}>No poems or stories are available yet.</Text>}
     </>}
     {tab==='Issues'&&<><Text style={s.pageTitle}>Issues</Text>
       {data.issues.length?<View style={s.shelf}>{data.issues.map(issueCard)}</View>:loading?<ActivityIndicator color={p.accent}/>:<Text style={s.body}>Our first issue is forthcoming.</Text>}
     </>}
     {tab==='Library'&&<><Text style={s.pageTitle}>Library</Text>
       {!libraryRows.length?<Text style={s.body}>Save a poem, story or issue to return to it here.</Text>:libraryRows.map(x=><View key={x.key} style={s.libraryRow}><Pressable accessibilityRole="button" onPress={()=>show(x.type,x.item)} style={s.libraryMain}>{x.type==='issue'&&<View style={s.miniCover}><Cover item={x.item} s={s}/></View>}<View style={{flex:1}}><Text style={s.kicker}>{x.type==='issue'?'Issue':x.type==='work'?CATS[x.item.category]||'Literature':'Book'}</Text><Text style={s.issueTitle}>{x.item.title}</Text>{x.type==='work'&&<Text style={s.meta}>{displayAuthor(x.item,data.authors)}</Text>}</View></Pressable><Pressable accessibilityRole="button" accessibilityLabel={'Remove '+x.item.title+' from library'} onPress={()=>toggle(x.type,x.item)} hitSlop={8}><Text style={s.remove}>×</Text></Pressable></View>)}
       <Pressable accessibilityRole="link" onPress={()=>openURL('https://www.thescandinavianquarterly.com/app-privacy-policy/')} style={{alignSelf:'flex-start',marginTop:16,paddingVertical:10}}><Text style={s.actionText}>App privacy policy</Text></Pressable>
     </>}
   </ScrollView>
   <View style={s.nav}>{[['Random','⤨'],['Issues','▤'],['Library','▱']].map(([name,symbol])=><Pressable key={name} accessibilityRole="tab" accessibilityState={{selected:tab===name}} onPress={()=>{setTab(name);setTranslated(false);}} style={s.navItem}><Text style={[s.navIcon,tab===name&&s.selected]}>{symbol}</Text><Text style={[s.navText,tab===name&&s.selected]}>{name}</Text></Pressable>)}</View>
   <Modal visible={!!detail} animationType="slide" onRequestClose={close}>
     <SafeAreaView style={s.root}>
       {detail?.type==='issue'&&issueReady(detail.item)?<IssueReader key={detail.item.id} palette={p} issue={detail.item} works={data.work} authors={data.authors} onClose={close} saved={marked('issue',detail.item)} onSave={()=>toggle('issue',detail.item)}/>:detail&&<>
         <View style={s.toolbar}><Action s={s} label="Close" onPress={close}/>{mark(detail.type,detail.item)}</View>
         <ScrollView contentContainerStyle={s.content}>
           {detail.type==='work'?<><View style={s.inlineActions}><Action s={s} label="A−" onPress={()=>setFont(x=>Math.max(14,x-2))}/><Action s={s} label="A+" onPress={()=>setFont(x=>Math.min(32,x+2))}/><Action s={s} label={dark?'Light':'Dark'} onPress={()=>setDark(x=>!x)}/></View><WorkText work={detail.item} authors={data.authors} s={s} p={p} font={font} translated={translated} onTranslation={()=>setTranslated(x=>!x)}/></>:detail.type==='issue'?<><View style={{maxWidth:260,alignSelf:'center',width:'100%'}}><Cover item={detail.item} s={s}/></View><Text style={s.workTitle}>{detail.item.title}</Text><Text style={s.kicker}>{detail.item.published?'Edition pending':'Forthcoming issue'}</Text><Text style={s.body}>{detail.item.description}</Text><Text style={s.meta}>{detail.item.published?'The EPUB edition is not available yet. Refresh once it has been published.':'The issue will be available to read when it is released.'}</Text></>:<><Text style={s.workTitle}>{detail.item.title}</Text><Text style={s.body}>{detail.item.description}</Text>{detail.item.url&&<Action s={s} label="View book" onPress={()=>openURL(detail.item.url)}/>}</>}
         </ScrollView>
       </>}
     </SafeAreaView>
   </Modal>
 </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><Main/></SafeAreaProvider>;}
const styles=p=>StyleSheet.create({
 root:{flex:1,backgroundColor:p.paper},mast:{paddingTop:13,paddingBottom:15,alignItems:'center',borderBottomWidth:1,borderColor:p.line},mastSmall:{fontSize:10,letterSpacing:3,color:p.ink},mastTitle:{fontSize:30,fontFamily:'serif',color:p.ink},
 content:{padding:22,paddingBottom:36,gap:16},pageTitle:{fontSize:29,fontFamily:'serif',color:p.ink,marginBottom:4},workTitle:{fontSize:31,lineHeight:38,fontFamily:'serif',color:p.ink,marginTop:10,marginBottom:10},kicker:{fontSize:11,letterSpacing:1.2,textTransform:'uppercase',color:p.muted,marginBottom:4},byline:{fontSize:15,color:p.muted,marginBottom:22},meta:{fontSize:13,lineHeight:19,color:p.muted},body:{fontSize:17,lineHeight:26,color:p.ink,fontFamily:'serif'},
 action:{borderWidth:1,borderColor:p.line,paddingHorizontal:15,paddingVertical:11,borderRadius:4,alignItems:'center'},actionText:{fontSize:14,color:p.accent},primary:{backgroundColor:p.accent,borderColor:p.accent},primaryText:{color:p.paper,fontWeight:'600',fontSize:14},mark:{paddingHorizontal:10,paddingVertical:11},markText:{fontSize:14,color:p.accent,fontWeight:'600'},topActions:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},inlineActions:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:14},rule:{height:1,backgroundColor:p.line},art:{width:'100%',height:250,marginBottom:16},summary:{borderTopWidth:1,borderColor:p.line,paddingVertical:16},
 shelf:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:22,paddingBottom:20},issueCard:{width:'47%',paddingBottom:12,borderBottomWidth:5,borderColor:p.shelf},cover:{aspectRatio:0.7,width:'100%',backgroundColor:p.panel,overflow:'hidden',borderWidth:1,borderColor:p.line},coverPlaceholder:{flex:1,padding:12,justifyContent:'space-between'},coverMast:{fontFamily:'serif',fontSize:12,color:p.ink,letterSpacing:1},coverTitle:{fontFamily:'serif',fontSize:19,color:p.ink},issueTitle:{fontFamily:'serif',fontSize:19,color:p.ink,marginTop:8,marginBottom:3},miniCover:{width:58},libraryRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:16,borderBottomWidth:1,borderColor:p.line},libraryMain:{flex:1,flexDirection:'row',gap:13,alignItems:'center'},remove:{fontSize:26,color:p.muted,paddingHorizontal:8},nav:{flexDirection:'row',borderTopWidth:1,borderColor:p.line,paddingVertical:10},navItem:{flex:1,alignItems:'center',gap:3},navIcon:{fontSize:25,color:p.muted},navText:{fontSize:12,color:p.muted},selected:{color:p.accent,fontWeight:'700'},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:12,borderBottomWidth:1,borderColor:p.line}
});
