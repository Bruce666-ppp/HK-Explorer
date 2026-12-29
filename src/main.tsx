import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Compass,Bookmark,Route,Settings,Languages,Sun,Moon,SlidersHorizontal,X,ArrowRight,Search,Database} from 'lucide-react'
import {asset,initial,type Dataset,type Lang,type Patch,type SearchIntent,type Tr} from './model.ts'
import {translator} from './i18n.ts'
import {Chips,Filters,type Props} from './Filters.tsx'
import './style.css'
import './results.css'
import {interpret} from './intent.ts'
import {search} from './search.ts'
import {Results} from './Results.tsx'
import {Health} from './Health.tsx'
export function read<T,>(k:string,value:T):T{try{return JSON.parse(localStorage.getItem('hk.'+k)||'null')??value}catch{return value}}
export function useLocal<T,>(key:string,def:T){
 const [value,set]=useState<T>(()=>read(key,def))
 useEffect(()=>{try{localStorage.setItem('hk.'+key,JSON.stringify(value))}catch{document.body.dataset.storage='error'}},[key,value])
 return [value,set] as const
}
export function Modal({title,close,children,drawer=false}:{title:string;close:()=>void;children:ReactNode;drawer?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 return <dialog ref={ref} aria-label={title} className={drawer?'drawer':''} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="modalcontent"><div className="modalhead row between"><strong>{title}</strong><button className="icon" aria-label="Close" onClick={close}><X/></button></div>{children}</div></dialog>
}
const nav=['discover','planner','saved','settings']
function useRoute(){
 const get=()=>Math.max(0,nav.indexOf(location.hash.slice(1)))
 const [route,set]=useState(get)
 useEffect(()=>{const change=()=>{set(get());window.scrollTo(0,0)};window.addEventListener('hashchange',change);return ()=>window.removeEventListener('hashchange',change)},[])
 return route
}
export function Hero({t,q,patch,stations}:Props){
 const [answer,reply]=useState('')
 function ask(value:string){
 if(!value.trim()){patch({q:''});reply('');return}
 if(/截止|有.*[餘余]票|[預预][約约].*[嗎吗]|報名.*嗎|官网|官網|availability/i.test(value)){reply(t('請點選活動標題，查看該場次的預約證據、截止時間及官方連結。','Open an event to check its deadline, booking evidence and official links.'));return}
 const change=interpret(value,q,stations)
 patch(change)
 const needs=(change.sort==='distance'||change.travel)&&!q.station&&!change.station
 reply(value+' · '+(needs?t('請在篩選中選擇出發站。','Select a departure station.'):change.q?t('已按關鍵字搜尋','Keyword search'):t('已更新條件，可在下方調整。','Filters updated below.')))
 set('')
 }
 const [text,set]=useState('')
 return <div className="hero">
 <div className="eyebrow"><span/>YOUR CITY. YOUR CURIOSITY.</div>
 <h1>{t('香港，今天想去哪裡？','Explore Hong Kong')}</h1>
 <form className="search" onSubmit={e=>{e.preventDefault();ask(text)}}><Search/><input aria-label={t('搜尋活動','Search events')} placeholder={t('明天下午看展，預算 150 港幣…','Tomorrow afternoon, art under HK$150…')} value={text} onChange={e=>set(e.target.value)}/><button className="primary">{t('探索','Explore')}<ArrowRight/></button></form>
 <div className="quick"><small>{t('規則模式','Rules mode')}</small>{[t('週末免費','Weekend free'),t('港島展覽','Island exhibitions'),t('音樂演出','Live music')].map((v,i)=><button key={i} onClick={()=>ask(i===1&&v==='Island exhibitions'?'HK Island exhibitions'.replace('HK','Hong Kong'):v)}>{v}</button>)}</div>
 {answer&&<p role="status" className="answer">{answer}</p>}
 </div>
}
const empty:Dataset={version:1,events:[],stations:[],sources:[],credit:''}
export interface AppProps extends Props {data:Dataset;route:number;refresh:()=>void;lang:Lang}
function Content({route,data,q,t,refresh,patch,stations}:AppProps){
 if(!route)return <Results {...{q,patch,t,stations}} rows={search(data.events,q,stations,t)}/>
 if(route===3)return <Health {...{t,data,refresh}}/>
 return <section className="surface"><h2>{t(['探索活動','我的行程','我的收藏','資料來源'][route],nav[route])}</h2><p>{data.events.length} · {q.q}</p><Database/></section>
}
function App(){
 const [lang,langSet]=useLocal<Lang>('lang','zh-Hant'),[dark,toggle]=useLocal('dark',false),t:Tr=translator(lang)
 const [q,set]=useState<SearchIntent>(initial),[drawer,show]=useState(false)
 const [data,put]=useState(empty),[status,state]=useState('loading'),[version,bump]=useState(0)
 const refresh=()=>bump(n=>n+1)
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dataset.theme=dark?'dark':'light'},[lang,dark])
 useEffect(()=>{let live=true;state('loading')
 fetch(asset+'data.json',{cache:'no-cache'}).then(r=>r.json()).then(v=>{if(v.version!==1||!Array.isArray(v.events))throw Error();if(live){put(v);state('ok')}}).catch(()=>{if(live)state('error')})
 return ()=>{live=false}},[version])
 const route=useRoute(),patch=(p:Patch)=>set(old=>({...old,...p})), props={t,q,patch,stations:data.stations}
 const names=[t('探索活動','Discover'),t('我的行程','Planner'),t('我的收藏','Saved'),t('設定','Settings')]
 return <>
 <header><div className="frame row"><a className="brand" href="#discover"><img alt="" width="38" height="38" src={asset+'mark.svg'}/>HK Explorer</a>
 <nav>{[Compass,Route,Bookmark,Settings].map((Icon,i)=><a key={i} href={'#'+nav[i]} aria-current={route===i?'page':undefined}><Icon/>{names[i]}</a>)}</nav>
 <div className="tools row"><label className="lang"><Languages/><select aria-label="Language" value={lang} onChange={e=>langSet(e.target.value as Lang)}><option value="zh-Hant">繁中</option><option value="zh-Hans">简中</option><option value="en">EN</option></select></label>
 <button className="icon" onClick={()=>toggle(!dark)} aria-label={t('切換主題','Switch theme')}>{dark?<Sun/>:<Moon/>}</button></div></div></header>
 <main className="frame">
 {route===0&&<Hero {...props}/>}
 {status!=='ok'&&<div role="status" className="notice">{status==='error'?t('資料載入失敗','Data unavailable'):t('正在載入…','Loading…')} {status==='error'&&<button onClick={refresh}>{t('重試','Retry')}</button>}</div>}
 <div className={route===0?'layout':''}>
 {route===0&&<><aside className="surface"><Filters {...props}/></aside>
 <button className="primary fab" onClick={()=>show(true)}><SlidersHorizontal/>{t('篩選活動','Filters')}</button>
 {drawer&&<Modal title={names[0]} drawer close={()=>show(false)}><Filters {...props}/><button className="primary wide dock" onClick={()=>show(false)}>{t('查看活動','Show results')}<ArrowRight/></button></Modal>}</>}
 <div className="results">{route===0&&<Chips {...props}/>}<Content {...props} data={data} route={route} refresh={refresh} lang={lang}/></div>
 </div></main>
 <footer className="frame"><b>HK Explorer</b> · Asia/Hong_Kong · HKD <a href="#settings">{t('資料來源與私隱','Sources & privacy')}</a><p>{data.credit}</p></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
