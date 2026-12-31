'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),game=$('game');
const rooms={
 hall:{label:'Hallway',center:.49,spots:[['door','Front door',.153,.57,.13],['keys','Key bowl',.307,.680,.15],['picture','Family photograph',.777,.426,.17],['kitchen','Kitchen',.394,.510,.13,'door'],['bedroom','Bedroom',.498,.510,.1,'door'],['living','Living room',.632,.535,.14,'door'],['study','Study',.929,.535,.13,'door']]},
 living:{label:'Living room',center:.62,spots:[['hall','Hallway',.170,.51,.15,'door'],['mantel','Mantel photograph',.493,.367,.14],['sofa','Sofa',.768,.631,.31],['lamp','Floor lamp',.940,.455,.15]]},
 kitchen:{label:'Kitchen',center:.49,spots:[['phone','Your phone',.488,.730,.14],['hall','Hallway',.925,.53,.15,'door']]},
 bedroom:{label:'Bedroom',center:.63,spots:[['worrybox','Worry box',.634,.585,.17],['mirror','Mirror',.744,.492,.18],['hall','Hallway',.923,.535,.15,'door']]},
 study:{label:'Study',center:.52,spots:[['letter','Sealed envelope',.496,.623,.15],['book','A book on the shelf',.765,.386,.16],['hall','Hallway',.927,.52,.15,'door']]}
};
const text={
 0:{
 phone:['Your phone is buzzing. Mara: “See you tomorrow! Don’t forget to leave the door unlocked for me.”','Silence the notifications','A little quiet. That’s all you need tonight.'],
 lamp:['Soft amber light spills over the sofa. You have been meaning to switch it off.','Turn off the lamp','The quiet deepens. You feel strangely relieved.'],
 keys:['Two brass keys in the bowl. Exactly where you will remember them.','Put the keys away','Everything is under control.'],
 picture:['A photograph of the old owners. They look so familiar for some reason.','Take a closer look','You wonder what it felt like to live here.'],
 mantel:['A family photograph. A place to belong, perhaps.','Look at the faces','They seem happy.'],
 sofa:['The sofa is surprisingly comfortable.','Sit for a moment','You could fall asleep here.'],
 worrybox:['A shoebox, wrapped in cheerful paper and held together with tape. Someone has made a place to leave their worries. There is a folded slip inside.','Put the slip back','A new home. A new beginning.'],
 mirror:['You look tired. But finally, you are home.','Look closer','For a moment, you feel like yourself again.'],
 letter:['A cream envelope, sealed with wax. It belongs to the previous owner.','Examine the envelope','You decide it can wait.'],
 door:['The key turns in the lock easily. A nice, sturdy door.','Check the lock','Nobody can bother you here.']
 },
 1:{
 phone:['Sent at 11:46 PM: “Mara, please stop coming over.” You do not remember writing it.','Read the conversation','You scroll back. The message is yours.'],
 lamp:['You could swear you left this lamp off. The switch is warm.','Touch the switch','How long has it been on?'],
 keys:['Your house key is missing from the set. The bowl is exactly where you left it.','Search the bowl','You must have moved it. But where?'],
 picture:['On the back, a sentence scratched into the frame: “You needed quiet.”','Read the inscription','Why would anyone write that?'],
 mantel:['A face in the photograph looks strangely familiar. You remember touching the frame, but not when.','Examine the photograph','You cannot quite make out the expression anymore.'],
 sofa:['You find a coat folded here. It is yours. You were wearing it a moment ago.','Look beneath the cushion','Nothing. You remember sitting here. Or do you?'],
 worrybox:['The wrapping paper looks a little faded. There is a folded note inside. The paper feels familiar.','Put the slip back','You don’t remember writing it.'],
 mirror:['For a second, the reflection seems to move before you do.','Look again','Everything appears normal.'],
 letter:['A note inside: “I began to believe the door was safer locked.”','Read the note','Someone else has been here before you.'],
 door:['The lock is turned from inside. You cannot find the right key.','Try the lock','You must have done it yourself.']
 },
 2:{
 phone:['Another call was made in the night, and another message sent. You cannot remember either one.','Read the messages','Mara has stopped replying.'],
 lamp:['The shadows persist no matter what you do with the switch.','Try the switch','The dark feels strangely comforting.'],
 keys:['The house key is still missing.','Search again','There is nothing useful here.'],
 picture:['You barely recognize the family. The frame has grown dusty.','Look closer','The faces seem to disappear into the shadows.'],
 mantel:['The photograph is faded. You hear your own footsteps from an empty room.','Listen','They stop when you stop.'],
 sofa:['The sofa looks worn, but feels like the only safe place in the house.','Sit down and stay',''],
 worrybox:['The cheerful wrapping paper is faded and peeling. Two strips of paper are waiting inside. Both are in your handwriting.','Put the slips back','You recognize the handwriting. Not the words.'],
 mirror:['Your reflection is looking toward the door.','Look away','Something in you wants to leave.'],
 letter:['The envelope is oddly heavy. A spare key is tucked inside.','Take the spare key','You feel an urge to put it back. You pocket it instead.'],
 door:['The door will not open without the missing key.','Try the handle','There must be another key somewhere.']
 }
};
const thoughts={
 home:{line:"Finally. A place of my own. Maybe I can breathe here."},
 kitchen:{line:"Just the phone. I can deal with everything else tomorrow."},
 living:{line:"It's so quiet. I wish I could keep it that way."},
 bedroom:{line:"That little box. Someone made it with such care."},
 study:{line:"Someone lived here before me. I wonder why they left."},
 lost:{line:"Did I fall asleep? How long have I been here?"},
 portrait:{line:"Scratch the family portrait. What? No. Why did I think that?",intrusive:true},
 mirror:{line:"Break the mirror. No. I don't want to do that.",intrusive:true},
 leave:{line:"I can leave. I don't have to listen to every thought."}
};
const thoughtSeen=new Set();let thoughtUntil=0,roomEntry=0,thoughtKey=null,soundChoice=null,thoughtTimer=null;
const voice=new Audio();voice.preload='auto';voice.volume=.79;
function cancelSpeech(){if('speechSynthesis' in window)window.speechSynthesis.cancel()}
function fallbackSpeak(t,key){if(!soundOn||thoughtKey!==key||!('speechSynthesis' in window))return;try{const u=new SpeechSynthesisUtterance(t.line);u.lang='en-US';u.rate=t.intrusive?.91:.87;u.pitch=.82;u.volume=.86;window.speechSynthesis.speak(u)}catch{}}
function stopThought(clear=true){voice.pause();cancelSpeech();if(clear){clearTimeout(thoughtTimer);thoughtKey=null;thoughtUntil=0;$('thought').classList.remove('visible','intrusive')}}
function playThought(key,force=false){
 if(!active||paused||ending||!thoughts[key]||thoughtSeen.has(key))return false;if(!force&&time<thoughtUntil)return false;
 const t=thoughts[key];thoughtSeen.add(key);clearTimeout(thoughtTimer);voice.pause();cancelSpeech();thoughtKey=key;thoughtUntil=time+7.1;$('thought-text').textContent=t.line;$('thought').classList.toggle('intrusive',!!t.intrusive);$('thought').classList.add('visible');
 if(soundOn){voice.src='voices/'+key+'.mp3';voice.volume=t.intrusive?.85:.76;voice.play().catch(()=>fallbackSpeak(t,key))}
 thoughtTimer=setTimeout(()=>{$('thought').classList.remove('visible','intrusive');thoughtKey=null},7000);return true;
}
function targetVisible(id){const o=rooms[room].spots.find(s=>s[0]===id);if(!o||!view)return false;const x=(o[2]*view.iw-view.sx)*view.scale,y=(o[3]*view.ih-view.sy)*view.scale;return x>view.w*.09&&x<view.w*.91&&y>view.h*.1&&y<view.h*.85}
function maybeThink(){if(selected||time-roomEntry<1.1)return;if(phase===0){playThought(room==='hall'?'home':room);return}if(room==='hall'&&phase===1&&!thoughtSeen.has('lost')){playThought('lost');return}if(room==='hall'&&phase===2&&!thoughtSeen.has('leave')){playThought('leave');return}if((room==='hall'&&targetVisible('picture'))||(room==='living'&&targetVisible('mantel')))playThought('portrait');if(room==='bedroom'&&targetVisible('mirror'))playThought('mirror')}
const assets={};let active=false,paused=false,ending=false,transition=false,room='hall',phase=0,time=0,age=0,keysTaken=false,bookDiscovered=false,selected=null,acted=new Set(),seen=new Set(),captionTimer=null,phaseTimer=null,lampOff=false,drag=null,camX=.49,camY=.50,tx=.49,ty=.50,view=null,last=performance.now(),rendered={x:-1,y:-1,age:-1,room:'',w:0,h:0,off:false},soundOn=false,audioCtx=null,amb=null,gain=null;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
function loadImg(url){const i=new Image();i.src=url;i.onload=()=>{rendered.room='';if(room&&selected)detail(selected)};i.onerror=()=>{rendered.room=''};return i}
for(const k of Object.keys(rooms))assets[k]={base:loadImg('panorama/'+k+'.webp'+(k==='bedroom'?'?v=6':'')),aged:loadImg('panorama/'+k+'-aged.webp'+(k==='bedroom'?'?v=6':''))};
const ready=i=>i.complete&&i.naturalWidth>0;const bookProp=loadImg('panorama/worry-box-prop.webp');const boxProp=loadImg('panorama/handmade-worry-box.webp');
function getView(){const a=assets[room].base,iw=a.naturalWidth||1774,ih=a.naturalHeight||887,w=canvas.clientWidth||1,h=canvas.clientHeight||1,scale=Math.max(w/(iw*.73),h/(ih*.93)),sw=w/scale,sh=h/scale;const minX=sw/(2*iw),minY=sh/(2*ih);tx=clamp(tx,minX,1-minX);ty=clamp(ty,minY,1-minY);camX=clamp(camX,minX,1-minX);camY=clamp(camY,minY,1-minY);return{iw,ih,w,h,sw,sh,sx:camX*iw-sw/2,sy:camY*ih-sh/2,scale,minX,minY}}
function draw(){view=getView();const {iw,ih,w,h,sw,sh,sx,sy}=view;const dpr=Math.min(devicePixelRatio||1,2),dw=Math.round(w*dpr),dh=Math.round(h*dpr);if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;rendered.room=''}
 if(rendered.room===room&&Math.abs(rendered.x-camX)<.0001&&Math.abs(rendered.y-camY)<.0001&&Math.abs(rendered.age-age)<.004&&rendered.w===dw&&rendered.h===dh&&rendered.off===lampOff)return;
 const a=assets[room];ctx.fillStyle='#16130f';ctx.fillRect(0,0,dw,dh);
 if(ready(a.base)){
  const dark=lampOff&&room==='living'?.83:1;ctx.filter='brightness('+((1-age*.09)*dark)+') saturate('+(1-age*.20)+')';ctx.drawImage(a.base,sx,sy,sw,sh,0,0,dw,dh);
  if(ready(a.aged)){const ax=a.aged.naturalWidth/iw,ay=a.aged.naturalHeight/ih;ctx.globalAlpha=smooth(.05,1,age);ctx.drawImage(a.aged,sx*ax,sy*ay,sw*ax,sh*ay,0,0,dw,dh);ctx.globalAlpha=1}
  ctx.filter='none';
 }else{ctx.fillStyle='#ddc6a4';ctx.font='16px Georgia';ctx.textAlign='center';ctx.fillText('Entering the room…',dw/2,dh/2)}
 rendered={x:camX,y:camY,age,room,w:dw,h:dh,off:lampOff};updateMarkers()
}
function detail(o){const c=$('detail'),c2=c.getContext('2d'),a=assets[room],img=a.base;const W=500,H=320;c.width=W;c.height=H;const prop=o[0]==='book'?bookProp:o[0]==='worrybox'?boxProp:null;if(prop&&ready(prop)){const scale=Math.max(W/prop.naturalWidth,H/prop.naturalHeight),dw=prop.naturalWidth*scale,dh=prop.naturalHeight*scale;c2.filter=o[0]==='worrybox'?'brightness('+(1-age*.2)+') saturate('+(1-age*.22)+')':'none';c2.drawImage(prop,(W-dw)/2,(H-dh)/2,dw,dh);c2.filter='none';return}if(!ready(img))return;const iw=img.naturalWidth,ih=img.naturalHeight,sw=iw*o[4],sh=sw*H/W,sx=clamp(iw*o[2]-sw/2,0,iw-sw),sy=clamp(ih*o[3]-sh/2,0,ih-sh);c2.drawImage(img,sx,sy,sw,sh,0,0,W,H);if(ready(a.aged)){c2.globalAlpha=smooth(.05,1,age);const ax=a.aged.naturalWidth/iw,ay=a.aged.naturalHeight/ih;c2.drawImage(a.aged,sx*ax,sy*ay,sw*ax,sh*ay,0,0,W,H);c2.globalAlpha=1}}
function updateMarkers(){if(!view)return;const layer=$('markers'),live=new Set();if(active&&!paused&&!transition&&!ending&&!selected)for(const o of rooms[room].spots){const x=(o[2]*view.iw-view.sx)*view.scale,y=(o[3]*view.ih-view.sy)*view.scale;if(x<27||x>view.w-27||y<65||y>view.h-90)continue;live.add(o[0]);let b=layer.querySelector('[data-id="'+o[0]+'"]');if(!b){b=document.createElement('button');b.className='hotspot'+(o[5]==='door'?' door':'');b.dataset.id=o[0];b.innerHTML='<i aria-hidden="true">'+(o[5]==='door'?'›':'')+'</i><span></span>';b.onclick=()=>{const item=rooms[room].spots.find(s=>s[0]===b.dataset.id);if(!item)return;if(item[5]==='door')move(item[0]);else inspect(item)};layer.appendChild(b)}const label=o[0]==='book'&&bookDiscovered?'Worry Box':phase===2&&o[0]==='letter'?'Sealed envelope':o[1];b.querySelector('span').textContent=label;b.setAttribute('aria-label',(o[5]==='door'?'Go to ':'Inspect ')+label);b.classList.toggle('done',acted.has(o[0])||(o[0]==='book'&&bookDiscovered));b.style.left=x+'px';b.style.top=y+'px'}
 for(const b of Array.from(layer.children))if(!live.has(b.dataset.id))b.remove();$('look-left').disabled=tx<=view.minX+.002;$('look-right').disabled=tx>=1-view.minX-.002;
}
function nav(){const doors=$('doors');doors.replaceChildren();for(const o of rooms[room].spots.filter(s=>s[5]==='door')){const b=document.createElement('button');b.textContent=o[0]==='hall'?'Return to hallway':o[1];b.onclick=()=>move(o[0]);doors.appendChild(b)}}
function goal(){const g=$('goal');if(phase===0){const left=['phone','lamp','keys'].filter(x=>!acted.has(x));g.textContent=left.length===3?'Settle in. Check your phone, the lamp and your keys.':left.length?'Still to do: '+left.map(x=>({phone:'phone',lamp:'lamp',keys:'keys'})[x]).join(' · '):'You can finally relax.'}else if(phase===1)g.textContent='Look closely. Something in the house has changed.';else g.textContent=keysTaken?'You have the spare key. What will you do?':'There is a spare key somewhere. Or you could stay.'}
function say(s,ms=4700){clearTimeout(captionTimer);$('narration').textContent=s;$('narration').classList.add('visible');captionTimer=setTimeout(()=>$('narration').classList.remove('visible'),ms)}
function setRoom(dest,center){room=dest;roomEntry=time;camX=tx=center??rooms[dest].center;camY=ty=.5;rendered.room='';$('location').textContent=rooms[dest].label;nav();$('markers').replaceChildren();draw()}
function move(dest){if(!active||paused||ending||transition||selected||!rooms[dest])return;transition=true;noise(.15,120,.06);$('markers').replaceChildren();$('fade').style.opacity='1';setTimeout(()=>{setRoom(dest);$('fade').style.opacity='0';transition=false;draw();updateMarkers();if(!seen.has(dest)){seen.add(dest);if(phase===0&&seen.size===3)say('Everything is where it belongs.',2800)}},360)}
const worrySlips=[[''],['No interruptions after dark.'],['No interruptions after dark.','I only wanted you safe.']];
function showSlips(){
 const container=$('worry-slips'),list=$('slip-list');container.classList.remove('hidden');list.replaceChildren();$('slip-feedback').textContent='Unfold the paper.';$('action').disabled=true;let opened=0;
 worrySlips[phase].forEach((sentence,i)=>{const b=document.createElement('button');b.type='button';b.className='paper-slip folded';b.textContent='Unfold '+(worrySlips[phase].length>1?'slip '+(i+1):'the slip');b.setAttribute('aria-expanded','false');b.onclick=()=>{if(b.classList.contains('unfolded'))return;b.classList.remove('folded');b.classList.add('unfolded');b.setAttribute('aria-expanded','true');b.textContent=sentence||' ';if(!sentence)b.setAttribute('aria-label','The unfolded slip is blank');opened++;$('slip-feedback').textContent=!sentence?'The paper is blank.':phase===2&&opened===2?'Both look like your handwriting.':opened===worrySlips[phase].length?'The handwriting looks like yours.':'There is another slip.';noise(.14,260,.035);if(opened===worrySlips[phase].length)$('action').disabled=false};list.appendChild(b)})
}
function inspect(o){if(!active||paused||transition||ending||selected)return;if(phase>0&&(o[0]==='picture'||o[0]==='mantel'))playThought('portrait',true);if(phase>0&&o[0]==='mirror')playThought('mirror',true);selected=o;let row=text[phase][o[0]];if(o[0]==='book')row=['A worn copy of Worry Box by Chris Panatier. Someone has slipped a handwritten note between the pages: “You are not the first to feel safe here.”','Remember the title','The words stay with you, long after you put the book back.'];if(phase===2&&o[0]==='door'&&keysTaken)row=['You have the spare key. The lock is ready to turn.','Unlock the door',''];if(phase===2&&o[0]==='letter'&&keysTaken)row=['The envelope is empty. You already took the key.','Read the note again','You know this has happened before.'];$('item-room').textContent=o[0]==='book'?'Study · A strange find':rooms[room].label;$('item-title').textContent=o[0]==='book'?'Worry Box':o[1];$('item-description').textContent=row[0];$('action').textContent=row[1];$('action').dataset.result=row[2];$('action').disabled=false;$('worry-slips').classList.add('hidden');$('inspect').classList.toggle('worry-inspection',o[0]==='worrybox');if(o[0]==='worrybox')showSlips();$('inspect').classList.remove('hidden');$('markers').replaceChildren();detail(o)}
function closeInspect(){selected=null;$('inspect').classList.add('hidden');updateMarkers()}
function act(){if(!selected||$('action').disabled)return;let id=selected[0],result=$('action').dataset.result;closeInspect();noise(.11,140,.05);if(id==='book'){bookDiscovered=true;say(result);updateMarkers();return}if(phase===2&&id==='door'&&keysTaken){finish('leave');return}if(phase===2&&id==='sofa'){finish('stay');return}if(phase===2&&id==='letter'){keysTaken=true;goal();say(result);return}if(phase===0&&id==='lamp'){lampOff=true;rendered.room=''}acted.add(id);goal();say(result);if((phase===0&&['phone','lamp','keys'].every(x=>acted.has(x)))||(phase===1&&acted.size>=3)){if(!phaseTimer)phaseTimer=setTimeout(()=>{phaseTimer=null;advance()},3500)}updateMarkers()}
function advance(){if(!active||ending)return;if(transition||paused||selected){phaseTimer=setTimeout(()=>{phaseTimer=null;advance()},700);return}transition=true;$('markers').replaceChildren();$('fade').style.opacity='1';noise(.7,70,.1);setTimeout(()=>{phase++;acted.clear();lampOff=false;age=Math.max(age,phase===2?.58:.24);time=Math.max(time,phase*40);$('clock').textContent=['MONDAY · 8:14 PM','TUESDAY · 11:46 PM','WEDNESDAY · 6:03 AM'][phase];setRoom('hall',phase===2?.23:.53);goal();$('fade').style.opacity='0';transition=false;say(phase===1?'You remember sitting down. Nothing after that.':'You blink. You are standing at the front door. You cannot remember walking here.',6000);updateMarkers()},900)}
function finish(kind){stopThought();ending=true;active=false;game.classList.remove('playing');$('markers').replaceChildren();$('fade').style.opacity='1';$('ending-title').textContent=kind==='leave'?'The door opens.':'Finally. Quiet.';$('ending-text').textContent=kind==='leave'?'The air outside is cold. You hear traffic, and your phone rings. For the first time in days, you know that your next step is yours.':'You settle into the sofa. You can hear the lock turn, but you are not worried. After all, you wanted peace and quiet.';$('book-connection').textContent=bookDiscovered?'Remember the book you found in the study? There is more waiting inside its pages.':'This house was only a glimpse of the darkness inside Worry Box.';setTimeout(()=>$('ending').classList.remove('hidden'),650)}
function reset(){stopThought();thoughtSeen.clear();clearTimeout(phaseTimer);phaseTimer=null;clearTimeout(captionTimer);$('narration').classList.remove('visible');active=true;paused=false;ending=false;transition=false;phase=0;time=0;age=0;keysTaken=false;bookDiscovered=false;lampOff=false;selected=null;acted.clear();seen.clear();game.classList.add('playing');for(const id of ['start','pause','ending','inspect'])$(id).classList.add('hidden');$('fade').style.opacity='0';$('clock').textContent='MONDAY · 8:14 PM';setRoom('hall');goal();say('Home. Finally.',3200);playThought('home',true)}
function pan(dx){if(!active||paused||selected||transition)return;tx+=dx;view=getView();draw()}
canvas.addEventListener('pointerdown',e=>{if(!active||paused||transition||selected)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const v=view||getView();tx-=(e.clientX-drag.x)/(v.scale*v.iw);ty-=(e.clientY-drag.y)/(v.scale*v.ih);drag.x=e.clientX;drag.y=e.clientY;getView()});
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,()=>drag=null);
$('look-left').onclick=()=>pan(-.19);$('look-right').onclick=()=>pan(.19);
addEventListener('keydown',e=>{if(e.key==='Escape'){if(selected)closeInspect();else if(active){if(paused)resume();else pause()}return}if(!active||paused||selected)return;if(['ArrowLeft','ArrowRight','a','d'].includes(e.key)){e.preventDefault();pan(e.key==='ArrowLeft'||e.key==='a'?-.055:.055)}});
function pause(){if(!active||ending)return;stopThought();if(selected)closeInspect();paused=true;$('pause').classList.remove('hidden');$('markers').replaceChildren()}
function resume(){paused=false;$('pause').classList.add('hidden');rendered.room='';draw();updateMarkers()}
$('menu').onclick=pause;$('resume').onclick=resume;$('brand').onclick=e=>{e.preventDefault();pause()};$('enter').onclick=()=>{if(soundChoice!==false&&!soundOn)setSound(true);reset()};$('restart').onclick=reset;$('again').onclick=reset;$('close-inspect').onclick=closeInspect;$('leave-item').onclick=closeInspect;$('action').onclick=act;
function noise(sec=.12,freq=80,vol=.04){if(!soundOn||!audioCtx)return;const n=Math.floor(audioCtx.sampleRate*sec),b=audioCtx.createBuffer(1,n,audioCtx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const source=audioCtx.createBufferSource(),lp=audioCtx.createBiquadFilter(),g=audioCtx.createGain();source.buffer=b;lp.type='lowpass';lp.frequency.value=freq;g.gain.value=vol;source.connect(lp).connect(g).connect(audioCtx.destination);source.start()}
function setSound(on){soundOn=!!on;soundChoice=soundOn;if(soundOn){try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();audioCtx.resume();if(!amb){const b=audioCtx.createBuffer(1,audioCtx.sampleRate*4,audioCtx.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=.98*v+.02*(Math.random()*2-1);d[i]=v}amb=audioCtx.createBufferSource();amb.buffer=b;amb.loop=true;gain=audioCtx.createGain();amb.connect(gain).connect(audioCtx.destination);amb.start()}gain.gain.value=.07}catch{gain=null}}else {if(gain)gain.gain.value=0;voice.pause();cancelSpeech()}$('sound').textContent=soundOn?'Sound on':'Sound off'};$('sound').onclick=()=>setSound(!soundOn);
function tick(now){const dt=Math.min(.25,(now-last)/1000);last=now;if(active&&!paused&&!ending&&!transition){time+=dt;age=Math.min(1,Math.max(phase===2?.58:phase===1?.24:0,time/220));if(gain&&soundOn)gain.gain.value=.07+.055*age;const speed=drag?1:Math.min(1,dt*12);camX+=(tx-camX)*speed;camY+=(ty-camY)*speed;if(Math.abs(camX-tx)<.0001)camX=tx;if(Math.abs(camY-ty)<.0001)camY=ty;maybeThink()}draw();requestAnimationFrame(tick)}
requestAnimationFrame(tick)
})();
