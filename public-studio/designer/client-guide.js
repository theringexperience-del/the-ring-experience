// A read-only walkthrough of the design in front of the client. Generate
// each illustration only when its step is visible. All lengths are in mm.
(()=>{
'use strict';
const palettes={
 silver:['#818994','#d0d8e1','#ffffff','#a5acb8','#f8fafb'],
 white:['#90887b','#e6e1da','#fff','#b1b0b0','#fdfbf6'],
 red:['#8e3927','#e58a6c','#ffe4d3','#ab4934','#fbb094'],
 rose:['#995944','#e7ad96','#ffefe2','#bf7052','#f8c6af'],
 yellow:['#875520','#e8b75b','#fff4b6','#bb8031','#f3ce85']
};
const repeat=(length,fn)=>Array.from({length},(_,i)=>fn(i)).join('');
const label=(x,y,text)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#503b28" font-size="14">'+text+'</text>';
const line=(d,attrs='',colour='#855932')=>'<path d="'+d+'" fill="none" stroke="'+colour+'" stroke-linecap="round" '+attrs+'/>';
const plate=(d,attrs='')=>'<path d="'+d+'" fill="url(#cgMetal)" stroke="#664321" stroke-opacity=".68" stroke-linejoin="round" '+attrs+'/>';
const coord=x=>Number(x.toFixed(2));
const diameter=c=>Number(c.diameter.toFixed(3));
function image(c,content){
 const ramp=palettes[c.metal];
 return '<svg aria-hidden="true" viewBox="0 0 320 170"><defs><linearGradient id="cgMetal" x2="90%" y2="40%">'+
  repeat(ramp.length,i=>'<stop offset="'+(i/(ramp.length-1))+'" stop-color="'+ramp[i]+'"/>')+
  '</linearGradient></defs>'+content+'</svg>'
}
function fit(c){
 const radius=56*c.diameter/(c.diameter+2*c.thickness);
 const k=Math.min(110/c.width,56/c.thickness);
 const w=c.width*k,t=c.thickness*k;
 return plate('M23 78a56 56 0 1 0 112 0a56 56 0 1 0-112 0M'+(79-radius)+' 78a'+radius+' '+radius+' 0 1 0 '+(2*radius)+' 0a'+radius+' '+radius+' 0 1 0 '+(-2*radius)+' 0','fill-rule="evenodd"')+
  line('M'+(79-radius)+' 78h'+(2*radius)+'m-6 -3 6 3-6 3M'+(79-radius+6)+' 75l-6 3 6 3')+
  label(79,158,'Ø '+diameter(c)+' mm')+
  (c.style==='rope'?plate('M'+(234-w/2)+' 78a'+w/4+' '+t/4+' 0 1 0 '+w/2+' 0a'+w/4+' '+t/4+' 0 1 0 '+(-w/2)+' 0M234 78a'+w/4+' '+t/4+' 0 1 0 '+w/2+' 0a'+w/4+' '+t/4+' 0 1 0 '+(-w/2)+' 0'):plate(window.sectionContour(c.profile,w,t,234,78)))+
  line('M'+(234-w/2)+' 33v10m0 -5h'+w+'m0 -5v10M304 '+(78-t/2)+'h-10m5 0v'+t+'m-5 0h10')+
  label(234,25,c.width+' mm')+label(234,130,c.thickness+' mm thick')+label(234,158,'Base profile')
}
function stock(c){
 const mark=c.metal==='silver'?'925':c.goldStandard==='marked'?String(({9:375,10:417,14:585,18:750,22:916})[c.karat]):c.karat+'K';
 return '<ellipse cx="160" cy="126" rx="100" ry="9" fill="#634222" opacity=".08"/>'+
  plate('M53 90L187 33 264 63 273 90 125 139 47 115Z')+
  plate('M54 89L187 33 264 63 123 113Z')+
  line('M123 113l2 26M54 89l-7 26')+
  '<text x="0" y="0" transform="translate(158 80) matrix(1 -.4 1 .5 0 0)" font-size="28" font-weight="600" letter-spacing="2" fill="#59412e" text-anchor="middle">'+mark+'</text>'
}
// Flatten both sides of the actual edited sweep, including split shoulders
// and local sculpting. This is an outline for discussion, never a cut length.
function outline(c,v){
 const shape=window.bandSweep(c,v),paths=[];
 let span=0;
 for(const rail of shape.paired?[-1,1]:[1]){
  for(const side of [-1,1]){
   const edges=[[],[]];
   for(let i=0;i<=64;i++){
    const a=side*(shape.stop+(Math.PI-shape.stop)*i/64),f=shape.at(a);
    for(const j of [0,1]){
     const y=shape.lateral(f,j?1:-1,rail);
     span=Math.max(span,Math.abs(y));
     edges[j].push([coord(160+141*a/Math.PI),y])
    }
   }
   paths.push(edges[0].concat(edges[1].reverse()))
  }
 }
 const ink=paths.map(points=>plate('M'+points.map(([x,y])=>x+' '+coord(77+y*49/span)).join('L')+'Z')).join('');
 return ink+line('M160 11V135M19 17V136M301 17V136','stroke-dasharray="3 4"')+
  label(160,155,shape.split?'Setting gap':'Top')+label(32,155,'Palm')+label(288,155,'Palm')
}
function forming(split){
 const arc=(x,open)=>{
  const half=open?19:0;
  return '<g transform="translate('+x+' 79)">'+
   '<circle r="40" fill="#e7e1d8" stroke="#c3b5a5"/>'+
   '<circle r="29" fill="none" stroke="#c3b5a5"/>'+
   '<circle r="5" fill="#aaa092"/>'+
   '<circle r="47" fill="none" stroke="url(#cgMetal)" stroke-width="13" transform="rotate(-90)" stroke-dasharray="'+(295.31-2*half)+' 44" stroke-dashoffset="'+(-half)+'"/>'+
   (open?'':line('M0 -41V-53'))+'</g>'
 };
 return arc(77,true)+arc(243,split)+(split?line('M227 19v14m32 0V19m0 7h-32'):'')+
  line('M144 79h32m-7 -6 7 6-7 6','stroke-width="1.6"')+
  label(77,156,'Shape')+label(243,156,split?'Leave room':'Meet the ends')
}
function stones(c,v,secured){
 // A labelled, magnified diagram, with the same side and clockwise
 // orientation as each stone in the top-view placement tool.
 // Every stone uses the same scale. Spread them apart only enough to
 // read the labels. A channel row of equal stones stays the same size.
 const placements=window.gemMounts(c,v),tracks=[];
 const cells=placements.map(({side,angle,span,across,centre},i)=>{
  const group=placements.filter(m=>m.side===side),rank=group.indexOf(placements[i])+1;
  const many=group.length>1;
  return {i,angle,span,across,centre,many,min:many?22:54,label:many?side[0].toUpperCase()+rank:side[0].toUpperCase()+side.slice(1)}
 }).sort((a,b)=>a.angle-b.angle);
 const channel=c.setting==='channel';
 const width=(m,s)=>Math.max(m.min,m.span*4*s+(channel?8:17));
 const total=s=>cells.reduce((n,m)=>n+width(m,s),0);
 const top=Math.max(...cells.map(m=>m.centre+m.across)),bottom=Math.min(...cells.map(m=>m.centre-m.across));
 let scale=Math.min(42/(top-bottom),...cells.map(m=>21/m.span));
 if(total(scale)>306){
  let low=0,high=scale;
  for(let i=0;i<12;i++){
   const mid=(low+high)/2;
   if(total(mid)>306)high=mid;else low=mid
  }
  scale=low
 }
 let left=(320-total(scale))/2;
 const stones=cells.map(m=>{
  const {i,centre,many}=m,{degrees}=placements[i];
  let gem=c.gems[i];
  const size=width(m,scale),hx=coord(left+size/2),hy=coord(72-(2*centre-top-bottom)*scale);
  left+=size;
  const k=i?window.RingSettings?.mountId?.(gem,v,c)||gem.mount:window.RingSettings?.active(c,v);
  const weight=gem.mountScale||1;
  gem=window.settingStone?.(gem,k)||gem;
  if(secured)tracks.push({x:hx,y:hy,k,h:m.across*scale*2,r:m.span*scale*2+3,w:Math.min(7,1.4*scale)*weight});
  const color=/^#[a-f0-9]{6}$/i.test(gem.color)?gem.color:'#7f96aa';
  const point=(t,k=1)=>{
   const [a,b]=window.stoneOutline(gem,t);
   return [coord(a*gem.width*scale*k),coord(-b*gem.length*scale*k)]
  };
  const path='M'+repeat(96,n=>point(n*Math.PI/48).join(' ')+' ')+'Z';
  const claw=i&&k?k==='claw'||k==='six':v===1||k==='splitClaw'||k==='splitSix';
  const pin=(t,r)=>{
   r=Math.min(r*weight,Math.min(gem.width,gem.length)*scale*.43);
   const [x,y]=point(t,1.06);
   if(claw&&(gem.shape==='pear'&&Math.cos(t)>0||gem.shape==='marquise')&&Math.abs(Math.sin(t))<.001)
    return plate('M-9 4L0 -5 9 4 7 8 0 2 -7 8Z','transform="translate('+x+' '+y+') rotate('+(y>0?180:0)+') scale('+r/5+')"');
   return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#cgMetal)" stroke="#876849" stroke-width=".7"/>'
  };
  const facets=gem.dome?'<ellipse cx="0" cy="'+(-gem.length*scale*.4)+'" rx="'+(gem.width*scale*.5)+'" ry="'+(gem.length*scale*.25)+'" fill="#fff" opacity=".44"/>':
   repeat(12,n=>'<path d="M0 0L'+point(n*Math.PI/6).join(' ')+'L'+point((n+1)*Math.PI/6).join(' ')+'Z" fill="'+(n%2?'white':'black')+'" opacity="'+(n%2?'.3':'.16')+'"/>')+
   '<path d="'+path+'" transform="scale(.57)" fill="'+color+'" stroke="white" stroke-opacity=".6" stroke-width="2"/>';
  const arc=(a,r)=>line('M'+repeat(25,l=>point(a+r*(l/12-1)).join(' ')+' '),'stroke-width="'+14*weight+'"','url(#cgMetal)');
  const half=k==='half'||k==='eastWest';
  let clips=half?repeat(2,j=>k==='half'?arc(j*Math.PI,.86):arc((j+.5)*Math.PI,.74)+
   (gem.shape==='marquise'||gem.shape==='pear'&&!j?arc(j*Math.PI,.32):'')):
   k==='step'?line(path,'stroke-width="26"','url(#cgMetal)')+line(path,'stroke-width="17"','#8c735c'):'';
  if(k==='ropeRim')clips=line(path,'stroke-width="24"','url(#cgMetal)')+line(path,'stroke-width="21" stroke-dasharray="2 6"','#987d59');
  if(k==='sunburst'||k==='scallop')clips=repeat(24,j=>{
   const a=j*Math.PI/12;
   return line('M'+point(a).join(' ')+'L'+point(a,k==='scallop'?1.15:j%2?1.24:1.36).join(' '),'stroke-width="'+(k==='scallop'?10:5)+'"','url(#cgMetal)')
  });
  const fluid=['molten','reef','raw','driftClaw'].includes(k);
  if(fluid){
   const edge='M'+repeat(96,j=>{
    const t=j*Math.PI/48;
    return point(t,1+weight*(.17+.07*Math.sin(5*t+i)+.055*Math.sin(8*t-.7))).join(' ')+' '
   })+'Z';
   clips=plate(edge,k==='raw'?'stroke-dasharray="6 4"':'')
  }
  const fine=k==='milgrain',count=fine?i?20:48:22;
  const tips=claw?(window.prongAngles?.(gem,k)||[.72,-.72,2.42,-2.42]).map(t=>pin(t,i?many?2:3:k==='twin'?3.4:k==='driftClaw'?7:5)).join(''):
   fine||!i&&v===3&&k!=='sunburst'?repeat(count,j=>pin(j*2*Math.PI/count,fine?i?1.3:2.3:3.7)):'';
  return '<g transform="translate('+hx+' '+hy+') rotate('+degrees+')">'+
   (secured?clips:'')+(secured&&!half&&!fluid&&k!=='channel'?line(path,'stroke-width="'+weight*(k==='flush'?3:i?claw?2:5:claw?5:14)+'"','url(#cgMetal)'):'')+
   '<path d="'+path+'" fill="'+color+'" stroke="#776350" stroke-width="1.3"/>'+facets+
   (secured?tips:'')+'</g>'+
   label(hx,153,m.label)
 }).join('');
 // Run the rails above and below the projected girdle. Keep separate
 // channels when an intervening stone has a different type of support.
 const rails=tracks.map(({x,y,k,h,r,w},i)=>{
  if(k!=='channel')return '';
  const next=tracks[i+1],prev=tracks[i-1];
  const l=prev?.k==='channel'?x:x-r;
  return [1,-1].map(d=>{
   const a=y+d*(h+.3*w);
   const end=next?.k==='channel'?[next.x,next.y+d*(next.h+.3*next.w)]:[x+r,a];
   const path='M'+l+' '+a+'H'+x+'L'+end.join(' ');
   return line(path,'stroke-width="'+(w+1.4)+'"',palettes[c.metal][0])+line(path,'stroke-width="'+w+'"',palettes[c.metal][1])
  }).join('')
 }).join('');
 return rails+stones
}
function surface(c){
 const marks={
  polished:()=>line('M78 53l-43 60M88 53l-42 60M257 53l-42 60','stroke-width="6" opacity=".8"','#fff'),
  brushed:()=>repeat(19,i=>line('M30 '+(56+i*3)+'h260','stroke-width=".7" opacity=".43"')),
  satin:()=>repeat(74,i=>line('M'+(31+i*3.25)+' 54l20 58','stroke-width=".8" opacity=".15"')),
  hammered:()=>repeat(3,j=>repeat(10,i=>'<ellipse cx="'+(40+(j%2)*10+25*i)+'" cy="'+(63+20*j)+'" rx="12" ry="9" fill="url(#cgMetal)" stroke="#945829" stroke-opacity=".25" transform="rotate('+((i%3-1)*18)+' '+(40+(j%2)*10+25*i)+' '+(63+20*j)+')"/>'))
 };
 return plate('M23 53L41 39H297V113L279 127H23Z')+plate('M23 53H279L297 39V113H23Z')+
  '<g opacity=".7">'+marks[c.finish]()+'</g>'
}

window.bandWidthRange=function(c,v=0){
 // Sample the same sweep as the renderer. Measure across both rails and
 // include shaped shoulders, the split ends and local edge sculpting.
 const sweep=window.bandSweep(c,v);
 let low=Infinity,high=0;
 for(let i=-256;i<=256;i++){
  const width=sweep.at(Math.sign(i||1)*Math.max(sweep.stop,Math.abs(i)*Math.PI/256)).width;
  low=Math.min(low,width);high=Math.max(high,width)
 }
 const widthRange=coord(low)===coord(high)?coord(high)+' mm':coord(low)+'–'+coord(high)+' mm';
 return {low:coord(low),high:coord(high),text:widthRange}
};

window.openClientGuide=function({c,v,style,metal,setting,finish,plan,material,profile,stoneList,engraving,card,modal,show,closeBtn,esc,I,close,returnToPreview}){
 const hasGem=!c.bare&&c.gems.length>0,split=hasGem&&v===2;
 const inset=hasGem&&['flush','channel'].includes(c.setting);
 const {high,text:widthRange}=window.bandWidthRange(c,v);
 const wide=high>=8,zones=window.hasZones(c),sculpt=window.hasSculpt(c);
 const band=window.BandEditor.summary(c);
 const pure=c.goldStandard==='marked'?({9:375,10:417,14:585,18:750,22:916})[c.karat]/1000:c.karat/24;
 const issues=hasGem?window.seatConcerns?.(c,v)||[]:[],steps=[];
 const step=(name,title,action,note,illustrate)=>steps.push({name,title,action:window.studioGuideText?.(name)||action,note,illustrate});
 step('Fit','Check the fit',
  'Try a sizer close to your band width. Aim for a comfortable fit over the knuckle, with room to bend your finger.',
  'Inside diameter '+diameter(c)+' mm. Modelled width ≈ '+widthRange+'. Base thickness '+c.thickness+' mm.'+
   (wide?' Wide bands can feel tighter. Check this width with your jeweller.':''),()=>fit(c));
 if(plan){
  step('Silver','Plan the silver',
   'Your ring uses 925 sterling silver. It contains 92.5% silver by weight. The studio prepares extra metal for shaping and finishing.',
   plan.ok?(inset?'Band before seat cuts ≈ ':'Finished band ≈ ')+plan.band.toFixed(2)+' g. Estimated stock '+plan.total.toFixed(2)+' g with '+plan.allowance+'% extra for shaping.'+
    (plan.length?' Starting strip ≈ '+plan.length.toFixed(1)+' mm.':' Confirm offcuts for this shape.')+
    (hasGem?(' Includes ≈ '+plan.mounting.toFixed(2)+' g for settings.')+' Stones excluded.':''):
    'Ask your jeweller to confirm the starting weight before making the band.',()=>stock(c));
 }else{
  step('Gold','Choose the gold',
   'You chose '+metal+'. That means '+coord(pure*100)+'% fine gold by weight. Compare a colour sample in daylight.',
   (material?.ok?'Prepare ≈ '+material.total.toFixed(2)+' g including '+material.allowance+'% extra on stock. '+
    (inset?'Band before seat cuts':'Finished band')+' ≈ '+material.band.toFixed(2)+' g. ':'')+
    'Confirm the alloy weight with your jeweller.'+(hasGem&&material?.ok?' Settings ≈ '+material.mounting.toFixed(2)+' g included. Stones excluded.':'')+
    (c.inlay?' Inlay excluded.':''),()=>stock(c));
 }
 const paired=['rope','twist','double'].includes(c.style);
 step('Outline','Map the band',
  (paired?'Follow the two strands from the palm to the top. Check where they sit together or apart.':
   'Trace the shape from the palm to the top. The studio uses this outline to plan the band before forming it.'),
  style+' · '+profile+' · '+band+'. Width across the band ≈ '+widthRange+'. '+(zones||sculpt?'Review each edited area with your jeweller.':'Check the width and edge shape against a sample.'),()=>outline(c,v));
 step('Form','Shape the ring',
  'The jeweller curves the band around a tapered rod called a mandrel. It supports the ring as it takes shape.',
  split?'The shoulders stay apart at the top to meet the stone setting.':'The jeweller aligns and joins the ends, then checks the roundness and inside diameter.',()=>forming(split));
 if(hasGem){
  const groups=new Map(),m=window.RingSettings;
  c.gems.forEach((g,i)=>{
   const pos=m.position(c,i).replace(/^(L|R)\w+ (\d)$/,'$1$2');
   const desc=[g.name,g.length+' × '+g.width+' mm',i?m.accent(g,v,c):'',g.mountScale&&g.mountScale!==1?'Setting '+Math.round(100*g.mountScale)+'%':''].filter(Boolean).join(' · ');
   if(!groups.has(desc))groups.set(desc,[]);
   groups.get(desc).push(pos)
  });
  const list=c.gems.length>3?Array.from(groups,([desc,ids])=>ids.join(', ')+' · '+desc).join('\n'):stoneList.join('\n');
  step('Layout','Check the stones',
   issues[0]||'Match the labels to the stones below. Ask your jeweller to check their sizes.',
   list,()=>stones(c,v,false))
 }
 const texture={hammered:'Look for small, overlapping impressions that catch the light.',polished:'Look for a bright, mirror-like reflection.',brushed:'Check that the fine lines run in the same direction.',satin:'Look for a soft, even sheen without bright patches.'};
 step('Finish','Refine the surface',
  'The jeweller smooths the inside and edges, then gives the outside your chosen finish.',
  finish+' · '+texture[c.finish]+' Try a sample against your skin.',()=>surface(c));
 if(hasGem){
  const detail=window.RingSettings?.active(c,v)&&window.RingSettings.note(c,v);
  const check={
   flush:'Ask your jeweller to check that the band is thick enough under the stone.',
   channel:'Check both rails hold every stone. Neighbouring stones should stay apart.',
   solitaire:'Check the height of the stone and make sure the tips feel smooth.',
   molten:'Run a finger around the rim. The curves should feel smooth all the way round.',
   reef:'Ask your jeweller to check the metal between the stones and around each edge.',
   raw:'Show the jeweller both sides of your stone. The setting needs to match its actual shape.',
   driftClaw:'Check each rounded tip. It should hold the stone without catching on fabric.'
  }[c.setting];
  step('Setting','Secure the stones',detail||[
   'A continuous rim of metal hugs the centre stone.',
   'Small claws rise from an open basket to hold the centre stone.',
   'The divided shoulders meet a rim that holds the centre stone.',
   'A rim holds the centre stone. Fine beads of metal frame its edge.'
  ][v],setting+' · '+(issues.length?issues.join(' '):check||'Ask the jeweller to check for loose stones and edges that catch.'),()=>stones(c,v,true))
 }
 if(engraving){
  step('Engraving','Check the inscription','Read the wording together. Confirm the type style and the position on the band before the final finish.',engraving,()=>{
   const mark=c.engraving;
   const mask=window.engravingMask?.(c);
   if(mask){
    const stamp=document.createElement('canvas');stamp.width=mask.w;stamp.height=mask.h;
    stamp.getContext('2d').putImageData(new ImageData(mask.data,mask.w,mask.h),0,0);
    return plate('M17 49Q160 81 303 49V112Q160 145 17 112Z')+
     '<image x="24" y="66" width="272" height="45" opacity=".75" href="'+stamp.toDataURL()+'"/>'+label(160,157,'Engraving')
   }
   const labelText=mark.text?esc(mark.text):'Fingerprint motif';
   const font=mark.style==='sans'?'Arial, sans-serif':'Georgia, serif';
   return plate('M17 49Q160 81 303 49V112Q160 145 17 112Z')+
    '<text x="160" y="99" text-anchor="middle" font-size="'+Math.min(19,378/Math.max(1,labelText.length))+'" fill="#4d311d" font-family="'+font+'" font-style="'+(mark.style==='script'?'italic':'normal')+'">'+labelText+'</text>'+label(160,157,'Engraving')
  })
 }
 step('Final fit','Try on your ring',
  issues[0]||'Bend your finger and check the fit over the knuckle. Look at the finish from every angle. Tell your jeweller if any edge feels sharp or too tight.',
  metal+' · '+finish+'\nØ '+diameter(c)+' mm · '+band);
 show('<header class="line"><div><h2 id="cgTitle">Ring making guide</h2><p>'+esc([style,hasGem?setting:null,metal].filter(Boolean).join(' · '))+'</p></div>'+closeBtn+'</header>'+
  '<div class="cgTrack"><span id="cgCount"></span><progress id="cgProgress" aria-label="Guide progress" max="'+steps.length+'"></progress>'+
  '<select id="cgJump" aria-label="Jump to a step">'+steps.map((s,i)=>'<option value="'+i+'">'+(i+1)+' · '+s.name+'</option>').join('')+'</select></div>'+
  '<div id="cgContent"><div id="cgArt" aria-hidden="true"></div><div id="cgWords" aria-live="polite" aria-atomic="true"><h3></h3><p></p><p></p></div></div>'+
  '<footer class="line"><button class="secondary" id="cgBack">'+I('back')+'Back</button><button class="primary" id="cgNext"></button></footer>','clientGuide');
 modal.setAttribute('aria-labelledby','cgTitle');
 const $=id=>modal.querySelector('#cg'+id);
 const count=$('Count'),progress=$('Progress'),jump=$('Jump'),art=$('Art'),back=$('Back'),next=$('Next');
 const [title,action,note]=$('Words').children;
 const translate=window.edTranslate;
 if(translate){$('Title').textContent=translate('guide');back.innerHTML=I('back')+translate('back')}
 let index=0;
 function render(i){
  index=i;
  const s=steps[i],last=i===steps.length-1;
  count.textContent='Step '+(i+1)+' of '+steps.length;
  progress.value=i+1;jump.value=i;
  title.textContent=s.title;action.textContent=s.action;note.textContent=s.note;
  if(s.illustrate)art.innerHTML=image(c,s.illustrate());
  else{
   const canvas=document.createElement('canvas');
   canvas.width=648;canvas.height=456;
   if(card?.dataset.ready==='yes')canvas.getContext('2d').drawImage(card,0,0,648,456);
   else{
    const pose={az:.45,elev:.58,roll:.13,zoom:.96};
    window.drawRing(canvas,c,v,{...pose,quick:true});
    window.StudioDisplay.exportView(canvas,{cfg:c,v},pose,{current:()=>canvas.isConnected}).catch(()=>{})
   }
   art.replaceChildren(canvas)
  }
  next.innerHTML=last?(returnToPreview?'Back to 3D':'Back to designer')+I('check'):'Next step '+I('arrow');
  if(translate)next.innerHTML=last?translate('done')+I('check'):translate('next')+I('arrow');
  if(!i&&document.activeElement===back)next.focus({preventScroll:true});
  back.disabled=!i;
  $('Content').scrollTop=0;
  modal.scrollTop=0
 }
 jump.onchange=()=>render(Number(jump.value));
 back.onclick=()=>{if(index>0)render(index-1)};
 next.onclick=()=>{if(index<steps.length-1)render(index+1);else (returnToPreview||close)()};
 render(0);
 modal.querySelector('.closeX').focus({preventScroll:true});
 return ()=>modal.removeAttribute('aria-labelledby')
};
})();
