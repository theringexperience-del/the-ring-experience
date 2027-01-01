// Only these date/status pairs cross the website boundary. The browser can
// neither choose the destination nor relay headers, identifiers or bodies.
const reply=(days=[],status=200)=>Response.json({days},{status,headers:{
 'Cache-Control':status===200?'public, max-age=15, s-maxage=45':'no-store',
 'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'
}});
export async function onRequestGet({request,env},send=fetch){
 const query=new URL(request.url).searchParams;
 const month=query.get('month')||'',tier=query.get('tier')||'',people=query.get('people')||'1';
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)||!['','essential','signature','ceremony'].includes(tier)||!/^[1-3]$/.test(people))return reply([],400);
 const now=Date.now()+19800000;
 if(month<new Date(now).toISOString().slice(0,7)||month>new Date(now+181*86400000).toISOString().slice(0,7))return reply();
 try{
  const target=new URL(env.STUDIO_WEBSITE_INTAKE_URL);
  const token=env.STUDIO_WEBSITE_INTAKE_TOKEN;
  if(target.protocol!=='https:'||target.pathname!=='/api/integrations/website-requests'||target.username||target.password||target.search||target.hash||
     typeof token!=='string'||!/^\S{32,256}$/.test(token))return reply([],503);
  target.search=new URLSearchParams({availability:month,tier,people}).toString();
  const res=await send(target,{redirect:'manual',signal:AbortSignal.timeout(3000),
    headers:{Accept:'application/json',Authorization:'Bearer '+token}});
  if(!res.ok)return reply([],503);
  const {days}=await res.json();
  if(!Array.isArray(days)||days.length>31)return reply([],503);
  return reply(days.filter(d=>typeof d?.date==='string'&&d.date.startsWith(month+'-')&&/^20\d\d-\d\d-\d\d$/.test(d.date)&&['available','full'].includes(d.status)).map(({date,status})=>({date,status})));
 }catch{return reply([],503)}
}
