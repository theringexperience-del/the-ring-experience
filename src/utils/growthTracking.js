import { hasAnalyticsConsent } from './consentState.js'
export function trackEvent(name, parameters={}) {
  if(typeof window==='undefined'||!hasAnalyticsConsent()||typeof window.gtag!=='function')return
  window.gtag('event',name,parameters)
}
export function rememberSource(){
  if(typeof window==='undefined'||!hasAnalyticsConsent())return
  try{const q=new URLSearchParams(window.location.search);const campaign=q.get('utm_campaign');if(q.get('utm_source')==='google'&&campaign==='gbp')sessionStorage.setItem('tre_lead_source','google-business-profile');else if(!sessionStorage.getItem('tre_lead_source')){const host=new URL(document.referrer||window.location.origin).hostname;const source=/^(www\.)?google\.[a-z.]+$/.test(host)?'google-search':/instagram\.com$/.test(host)?'instagram':'direct-or-other';sessionStorage.setItem('tre_lead_source',source)}}catch{}
}
export function leadSource(form,kind){let source='unknown';if(!hasAnalyticsConsent())return [form,kind,source].join(' / ');try{const value=sessionStorage.getItem('tre_lead_source');if(['google-business-profile','google-search','instagram','direct-or-other'].includes(value))source=value}catch{}return [form,kind,source].join(' / ')}
