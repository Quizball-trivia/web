'use client';
import { useEffect,useRef,useState } from 'react';
import { Check } from 'lucide-react';
import { Dialog,DialogContent,DialogTitle,DialogDescription } from '@/components/ui/dialog';
import { ModalCloseButton } from '@/components/shared/ModalCloseButton';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthStore } from '@/stores/auth.store';
import { claimSurvey,dismissSurvey,submitSurvey,surveyKey } from './season3.repo';

export function Season3Survey(){
  const userId=useAuthStore(s=>s.user?.id);
  return userId?<PlayerSeason3Survey key={userId} userId={userId}/>:null;
}
function PlayerSeason3Survey({userId}:{userId:string}){
  const {locale,t}=useLocale();
  const [prompt,setPrompt]=useState<{matchId:string}|null>(null);
  const [idea,setIdea]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(false);
  const submitting=useRef(false);
  useEffect(()=>{
    if(!userId)return;
    let cancelled=false;
    let attempts=0;
    let timer:ReturnType<typeof setTimeout>;
    const run=async()=>{
      try{
        const raw=sessionStorage.getItem(surveyKey(userId));if(!raw)return;
        if(Number(localStorage.getItem(`${surveyKey(userId)}.snooze`))>Date.now())return;
        const pending=JSON.parse(raw) as {matchId:string;at:number};
        if(!pending.matchId||Date.now()-pending.at>30*60*1000){sessionStorage.removeItem(surveyKey(userId));return;}
        if(document.querySelector('[role="dialog"]')){timer=setTimeout(run,3000);return;}
        const result=await claimSurvey(pending.matchId);
        if(cancelled)return;
        if(result.kind!=='idea')sessionStorage.removeItem(surveyKey(userId));
        if(result.kind==='idea'){setIdea('');setDone(false);setError(false);setPrompt({matchId:pending.matchId});}
      }catch{if(!cancelled&&++attempts<3)timer=setTimeout(run,3000);}
    };
    timer=setTimeout(run,1000);
    return()=>{cancelled=true;clearTimeout(timer);};
  },[userId]);
  const close=async()=>{
    if(submitting.current||!prompt)return;
    if(done){setPrompt(null);return;}
    submitting.current=true;setBusy(true);setError(false);
    try{localStorage.setItem(`${surveyKey(userId)}.snooze`,String(Date.now()+7*86400000));}catch{/* Storage may be disabled. */}
    setPrompt(null);
    try{await dismissSurvey(prompt.matchId);sessionStorage.removeItem(surveyKey(userId));}catch{/* Local snooze still protects this browser while offline. */}finally{submitting.current=false;setBusy(false);}
  };
  const send=async()=>{
    if(submitting.current||!prompt)return;
    if(!idea.trim())return;
    submitting.current=true;setBusy(true);setError(false);
    try{
      await submitSurvey(prompt.matchId,locale,{kind:'idea',idea:idea.trim()});
      try{sessionStorage.removeItem(surveyKey(userId));}catch{/* The server response is already saved. */}
      setDone(true);
    }catch{setError(true);}finally{submitting.current=false;setBusy(false);}
  };
  return <Dialog open={!!prompt} onOpenChange={open=>{if(!open)void close();}}>
    <DialogContent className="bg-brand-blue text-white border-white/20 rounded-3xl p-6 sm:p-8 max-h-[90dvh] overflow-y-auto [&>button:last-child]:hidden" aria-describedby="season3-description">
      <ModalCloseButton onClose={()=>{void close();}}/>
      <p className="text-brand-yellow font-bold text-xs tracking-widest pr-14 min-h-12">{t('season3.eyebrow')}</p>
      <DialogTitle className={done?'text-center text-2xl':'text-lg font-bold'}>{t(done?'season3.thanks':'season3.ideaQuestion')}</DialogTitle>
      <DialogDescription id="season3-description" className={done?'sr-only':'text-white/90 text-sm leading-relaxed'}>{t(done?'season3.thanks':'season3.update')}</DialogDescription>
      {done?<div className="flex justify-center"><Check className="rounded-full bg-brand-yellow text-black p-3 size-16"/></div>:<div>
        <label className="sr-only" htmlFor="season3-idea">{t('season3.ideaQuestion')}</label>
        <textarea id="season3-idea" value={idea} onChange={e=>setIdea(e.target.value)} disabled={busy} maxLength={500} placeholder={t('season3.placeholder')} className="w-full min-h-40 rounded-2xl border border-white/40 bg-black/15 p-4 text-white placeholder:text-white/70 focus:outline-brand-yellow"/>
        <p className="text-right text-xs text-white/75 mt-2">{idea.length} / 500</p>
      </div>}
      {error&&<p role="alert" className="text-white font-bold">{t('season3.error')}</p>}
      <button disabled={busy||!done&&!idea.trim()} onClick={()=>{void(done?close():send());}} className="bg-brand-yellow text-black rounded-xl p-4 font-bold disabled:opacity-50">{t(done?'season3.back':busy?'season3.sending':'season3.send')}</button>
      {!done&&<button disabled={busy} onClick={()=>{void close();}} className="text-white/85 p-2">{t('season3.later')}</button>}
    </DialogContent>
  </Dialog>;
}
