/* نهارنا - Nharna. All data lives in localStorage key "nharna_v1". New settings get defaults, existing data is never erased. */
const $=s=>document.querySelector(s),KEY='nharna_v1';
const CATS={study:['دراسة','#4f7cff','📚'],sport:['رياضة','#22c55e','🏃'],quran:['قرآن','#10b981','📖'],work:['عمل','#8b5cf6','💼'],reading:['قراءة','#f97316','📕'],personal:['شخصي','#ec4899','🙂'],other:['أخرى','#64748b','✨']};
const PR={1:['منخفضة',10],2:['متوسطة',20],3:['عالية',30]};
const DEF={tasks:[],goals:[],xp:0,settings:{dark:false,notif:true,sound:'beep',snooze:10,lang:'ar'}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){try{const d=JSON.parse(localStorage.getItem(KEY))||{};return{...DEF,...d,settings:{...DEF.settings,...d.settings}}}catch(e){return JSON.parse(JSON.stringify(DEF))}}
let S=load(),view='home',selDate=ymd(new Date()),calM=new Date(),filter='all';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('تعذر الحفظ')}};
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const pd=s=>new Date(s+'T00:00:00'),today=()=>ymd(new Date());
function occurs(t,d){if(d<t.date)return false;if(d===t.date)return true;if(t.rec==='daily')return true;return t.rec==='weekly'&&pd(d).getDay()===pd(t.date).getDay()}
const on=d=>S.tasks.filter(t=>occurs(t,d)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
const isDone=(t,d)=>(t.doneDates||[]).includes(d);
const doneCount=d=>S.tasks.filter(t=>isDone(t,d)).length;
function streak(){let n=0,d=new Date();if(!doneCount(ymd(d)))d.setDate(d.getDate()-1);while(doneCount(ymd(d))){n++;d.setDate(d.getDate()-1)}return n}
const level=()=>Math.floor(S.xp/100)+1;
function badges(){const c=S.tasks.reduce((a,t)=>a+(t.doneDates||[]).length,0);return[['🌱','أول مهمة',c>=1],['🔥','٣ أيام متتالية',streak()>=3],['⭐','١٠ مهام',c>=10],['💎','١٠٠ نقطة',S.xp>=100],['🏆','٥٠ مهمة',c>=50],['🚀','المستوى ٥',level()>=5]]}
const MOT=['كل خطوة صغيرة تقرّبك من هدفك 💪','ابدأ الآن، وستشكر نفسك لاحقًا ✨','الاستمرارية أهم من الكمال 🌟','يومك بين يديك، اجعله مميزًا 🎯'];
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2500)}
/* ---------- sound ---------- */
function beep(){if(S.settings.sound==='none')return;try{const a=new(window.AudioContext||window.webkitAudioContext)(),f=S.settings.sound==='bell'?[880,1320,880]:[660,880];f.forEach((h,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=h;o.connect(g);g.connect(a.destination);const t=a.currentTime+i*.25;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.start(t);o.stop(t+.25)})}catch(e){}}
/* ---------- notifications ---------- */
const LN=()=>window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
const nid=(id,d)=>{let h=0;for(const c of id+d)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)%2000000000};
async function askPerm(){const L=LN();if(L){const r=await L.requestPermissions();return r.display==='granted'}
 if(!('Notification'in window)){toast('المتصفح لا يدعم الإشعارات');return false}
 return(await Notification.requestPermission())==='granted'}
async function scheduleAll(){const L=LN();if(!L)return;
 try{await L.createChannel({id:'nharna_tasks',name:'تذكيرات المهام',importance:5,sound:'default',vibration:true});
 await L.registerActionTypes({types:[{id:'TASK',actions:[{id:'done',title:'تم ✔'},{id:'snooze',title:'تأجيل'}]}]});
 const p=await L.getPending();if(p.notifications.length)await L.cancel({notifications:p.notifications});
 if(!S.settings.notif)return;const list=[],now=Date.now();
 for(let i=0;i<14;i++){const d=new Date();d.setDate(d.getDate()+i);const ds=ymd(d);
  S.tasks.filter(t=>t.remind&&t.time&&occurs(t,ds)&&!isDone(t,ds)).forEach(t=>{const at=new Date(ds+'T'+t.time+':00');if(at.getTime()>now)list.push({id:nid(t.id,ds),title:'نهارنا: '+t.title,body:t.desc||'حان وقت المهمة',schedule:{at,allowWhileIdle:true},channelId:'nharna_tasks',actionTypeId:'TASK',extra:{tid:t.id,date:ds}})})}
 if(list.length)await L.schedule({notifications:list.slice(0,60)})}catch(e){console.warn(e)}}
function notify(t,ds){beep();const msg='حان وقت: '+t.title;toast(msg);
 if('Notification'in window&&Notification.permission==='granted'){const o={body:t.desc||'نهارنا',tag:t.id+ds,icon:'icons/icon-192.png',data:{tid:t.id,date:ds},actions:[{action:'done',title:'تم ✔'},{action:'snooze',title:'تأجيل'}],requireInteraction:true};
 navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification('نهارنا',o)).catch(()=>new Notification('نهارنا',o))}}
const fired={};
setInterval(()=>{if(!S.settings.notif||LN())return;const n=new Date(),ds=ymd(n),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
 S.tasks.forEach(t=>{const tm=t.snoozeTo&&t.snoozeTo.date===ds?t.snoozeTo.time:t.time;if(t.remind&&tm===hm&&occurs(t,ds)&&!isDone(t,ds)&&!fired[t.id+ds+hm]){fired[t.id+ds+hm]=1;notify(t,ds)}})},15000);
function snooze(tid,ds){const t=S.tasks.find(x=>x.id===tid);if(!t)return;const n=new Date(Date.now()+S.settings.snooze*6e4);t.snoozeTo={date:ymd(n),time:String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};save();toast('تم التأجيل '+S.settings.snooze+' دقائق')}
if(LN())LN().addListener('localNotificationActionPerformed',a=>{const e=a.notification.extra||{};if(a.actionId==='done')toggle(e.tid,e.date);else if(a.actionId==='snooze'){const t=S.tasks.find(x=>x.id===e.tid);if(t){const n=new Date(Date.now()+S.settings.snooze*6e4);LN().schedule({notifications:[{id:nid(e.tid,'s'+Date.now()),title:'نهارنا: '+t.title,body:'تذكير مؤجل',schedule:{at:n,allowWhileIdle:true},channelId:'nharna_tasks',actionTypeId:'TASK',extra:e}]})}}});
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',e=>{const m=e.data||{};if(m.type==='done')toggle(m.tid,m.date);if(m.type==='snooze')snooze(m.tid,m.date)});
 window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
/* ---------- actions ---------- */
function toggle(id,ds){const t=S.tasks.find(x=>x.id===id);if(!t)return;t.doneDates=t.doneDates||[];const i=t.doneDates.indexOf(ds),xp=PR[t.pr||2][1];
 if(i<0){t.doneDates.push(ds);S.xp+=xp;toast('أحسنت! +'+xp+' نقطة 🎉')}else{t.doneDates.splice(i,1);S.xp=Math.max(0,S.xp-xp)}save();render();scheduleAll()}
function del(id){if(confirm('حذف هذه المهمة؟')){S.tasks=S.tasks.filter(t=>t.id!==id);save();render();scheduleAll()}}
function form(id,date){const t=S.tasks.find(x=>x.id===id)||{title:'',desc:'',cat:'personal',date:date||selDate,time:'',pr:2,rec:'none',remind:true};
 const m=$('#modal');m.hidden=false;m.innerHTML=`<div class="sheet"><h2>${id?'تعديل المهمة':'مهمة جديدة'}</h2>
 <label>اسم المهمة</label><input id="f_t" value="${esc(t.title)}"><label>الوصف</label><textarea id="f_d" rows="2">${esc(t.desc)}</textarea>
 <label>التصنيف</label><select id="f_c">${Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${k===t.cat?'selected':''}>${v[2]} ${v[0]}</option>`).join('')}</select>
 <div class="g"><div><label>التاريخ</label><input type="date" id="f_dt" value="${t.date}"></div><div><label>الوقت</label><input type="time" id="f_tm" value="${t.time||''}"></div></div>
 <div class="g"><div><label>الأولوية</label><select id="f_p">${Object.entries(PR).map(([k,v])=>`<option value="${k}" ${+k===+t.pr?'selected':''}>${v[0]}</option>`).join('')}</select></div>
 <div><label>التكرار</label><select id="f_r"><option value="none">بدون</option><option value="daily" ${t.rec==='daily'?'selected':''}>يوميًا</option><option value="weekly" ${t.rec==='weekly'?'selected':''}>أسبوعيًا</option></select></div></div>
 <label class="row"><input type="checkbox" id="f_n" style="width:auto" ${t.remind?'checked':''}> تذكير عند الموعد</label><br>
 <div class="row"><button class="btn" id="f_s">حفظ</button><button class="btn alt" id="f_x">إلغاء</button></div></div>`;
 $('#f_x').onclick=()=>m.hidden=true;
 $('#f_s').onclick=async()=>{const title=$('#f_t').value.trim();if(!title)return toast('اكتب اسم المهمة');
  const o={...t,title,desc:$('#f_d').value.trim(),cat:$('#f_c').value,date:$('#f_dt').value||today(),time:$('#f_tm').value,pr:+$('#f_p').value,rec:$('#f_r').value,remind:$('#f_n').checked,snoozeTo:null};
  if(id)Object.assign(t,o);else{o.id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);o.doneDates=[];S.tasks.push(o)}
  save();m.hidden=true;if(o.remind&&o.time&&S.settings.notif)await askPerm();render();scheduleAll()}}
const card=(t,d)=>{const c=CATS[t.cat]||CATS.other;return`<div class="card task ${isDone(t,d)?'done':''}" style="--c:${c[1]}"><div class="ic">${c[2]}</div><div class="b"><div class="t"><b>${esc(t.title)}</b></div><div class="mu">${c[0]}${t.time?' · ⏰ '+t.time:''}${t.rec!=='none'?' · 🔁':''}${t.pr==3?' · 🔴':''}</div></div>
 <button class="sm" onclick="form('${t.id}')">✏️</button><button class="sm" onclick="del('${t.id}')">🗑️</button><button class="chk" onclick="toggle('${t.id}','${d}')">${isDone(t,d)?'✓':''}</button></div>`};
const list=(ts,d)=>ts.length?ts.map(t=>card(t,d)).join(''):'<p class="mu" style="text-align:center;padding:20px">لا مهام هنا. اضغط + لإضافة مهمة.</p>';
/* ---------- views ---------- */
function home(){const d=today(),ts=on(d),dn=ts.filter(t=>isDone(t,d)).length,p=ts.length?Math.round(dn/ts.length*100):0,h=new Date().getHours();
 return`<p class="mu">${new Date().toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p><h1>${h<12?'صباح الخير ☀️':h<18?'مساء النور 🌤️':'مساء الخير 🌙'}</h1><br>
 <div class="hero"><div class="row sp"><b>تقدّم اليوم</b><b class="big">${p}%</b></div><div class="bar"><i style="width:${p}%"></i></div><div class="row sp"><span>✅ مكتملة: ${dn}</span><span>⏳ متبقية: ${ts.length-dn}</span></div><p style="margin-top:10px;font-size:14px">${MOT[new Date().getDate()%MOT.length]}</p></div>
 <h2>مهام اليوم</h2>${list(ts,d)}`}
function tasksV(){const chips=`<div class="chips"><button class="chip ${filter==='all'?'on':''}" onclick="filter='all';render()">الكل</button>${Object.entries(CATS).map(([k,v])=>`<button class="chip ${filter===k?'on':''}" onclick="filter='${k}';render()">${v[2]} ${v[0]}</button>`).join('')}</div>`;
 const ts=S.tasks.filter(t=>filter==='all'||t.cat===filter).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 return`<h1>المهام</h1><br>${chips}${ts.length?ts.map(t=>card(t,t.rec==='none'?t.date:(occurs(t,today())?today():t.date))).join(''):list([],'')}`}
function calV(){const y=calM.getFullYear(),m=calM.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();let c='';
 ['أحد','إثن','ثلا','أرب','خمي','جمع','سبت'].forEach(x=>c+=`<small class="mu">${x}</small>`);for(let i=0;i<first;i++)c+='<span></span>';
 for(let i=1;i<=n;i++){const d=ymd(new Date(y,m,i));c+=`<button class="${d===selDate?'sel':''} ${d===today()?'tod':''}" onclick="selDate='${d}';render()">${i}${on(d).length?'<i></i>':''}</button>`}
 return`<div class="row sp"><button class="btn alt" onclick="calM=new Date(${y},${m+1},1);render()">›</button><h1 style="font-size:19px">${calM.toLocaleDateString('ar',{month:'long',year:'numeric'})}</h1><button class="btn alt" onclick="calM=new Date(${y},${m-1},1);render()">‹</button></div><br><div class="cal">${c}</div>
 <h2>مهام ${pd(selDate).toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long'})}</h2>${list(on(selDate),selDate)}`}
function rate(days){let a=0,b=0;for(let i=0;i<days;i++){const d=new Date();d.setDate(d.getDate()-i);const ds=ymd(d);b+=on(ds).length;a+=on(ds).filter(t=>isDone(t,ds)).length}return b?Math.round(a/b*100):0}
function goalsHTML(){return['daily','weekly','monthly'].map(k=>{const L={daily:'يومية',weekly:'أسبوعية',monthly:'شهرية'}[k];return`<div class="card"><b>أهداف ${L}</b>${S.goals.filter(g=>g.type===k).map(g=>`<div class="row sp" style="margin-top:8px"><label class="row" style="margin:0;color:var(--tx)"><input type="checkbox" style="width:auto" ${g.done?'checked':''} onchange="goalT('${g.id}')"> <span style="${g.done?'text-decoration:line-through':''}">${esc(g.text)}</span></label><button class="sm" onclick="goalD('${g.id}')">🗑️</button></div>`).join('')}<div class="row" style="margin-top:8px"><input id="g_${k}" placeholder="هدف جديد"><button class="btn" onclick="goalA('${k}')">+</button></div></div>`}).join('')}
const goalA=k=>{const v=$('#g_'+k).value.trim();if(v){S.goals.push({id:'g'+Date.now(),type:k,text:v,done:false});save();render()}};
const goalT=id=>{const g=S.goals.find(x=>x.id===id);g.done=!g.done;if(g.done){S.xp+=15;toast('هدف محقق! +15 نقطة 🎯')}save();render()};
const goalD=id=>{S.goals=S.goals.filter(g=>g.id!==id);save();render()};
function statsV(){const bars=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);bars.push([d.toLocaleDateString('ar',{weekday:'narrow'}),doneCount(ymd(d))])}const mx=Math.max(1,...bars.map(b=>b[1])),tot=S.tasks.reduce((a,t)=>a+(t.doneDates||[]).length,0);
 return`<h1>الإحصائيات</h1><br><div class="card"><div class="ring" style="--p:${rate(1)}"><span>${rate(1)}%</span></div><p class="mu" style="text-align:center;margin-top:8px">إنجاز اليوم</p></div>
 <div class="g"><div class="card"><div class="big">${rate(7)}%</div><span class="mu">هذا الأسبوع</span></div><div class="card"><div class="big">${rate(30)}%</div><span class="mu">هذا الشهر</span></div><div class="card"><div class="big">🔥 ${streak()}</div><span class="mu">أيام متتالية</span></div><div class="card"><div class="big">${S.xp} XP</div><span class="mu">المستوى ${level()} · ${tot} مهمة مكتملة</span></div></div>
 <div class="card"><b>المهام المنجزة آخر ٧ أيام</b><div class="bars" style="margin-top:10px">${bars.map(b=>`<div><i style="height:${b[1]/mx*80}px"></i>${b[1]}<br>${b[0]}</div>`).join('')}</div></div>
 <h2>الأوسمة</h2>${badges().map(b=>`<span class="badge ${b[2]?'':'off'}">${b[0]} ${b[1]}</span>`).join('')}<h2>الأهداف</h2>${goalsHTML()}`}
function setV(){const s=S.settings;return`<h1>الإعدادات</h1><br>
 <div class="card"><label class="row" style="color:var(--tx)"><input type="checkbox" style="width:auto" ${s.dark?'checked':''} onchange="set('dark',this.checked)"> الوضع الداكن 🌙</label>
 <label>اللغة</label><select onchange="set('lang',this.value)"><option value="ar">العربية</option></select></div>
 <div class="card"><label class="row" style="color:var(--tx)"><input type="checkbox" style="width:auto" ${s.notif?'checked':''} onchange="set('notif',this.checked);if(this.checked)askPerm().then(ok=>toast(ok?'تم تفعيل الإشعارات':'لم يتم منح الإذن'))"> تفعيل التذكيرات 🔔</label>
 <label>صوت التنبيه</label><select onchange="set('sound',this.value);beep()"><option value="beep" ${s.sound==='beep'?'selected':''}>نغمة</option><option value="bell" ${s.sound==='bell'?'selected':''}>جرس</option><option value="none" ${s.sound==='none'?'selected':''}>بدون صوت</option></select>
 <label>مدة التأجيل (دقائق)</label><input type="number" min="1" max="120" value="${s.snooze}" onchange="set('snooze',+this.value||10)">
 <br><br><div class="note">${LN()?'أنت تستخدم تطبيق الأندرويد: التذكيرات تُجدول كإشعارات أصلية وتعمل والتطبيق مغلق.':'تنبيه صادق: في نسخة الويب (GitHub Pages) لا يمكن ضمان وصول التذكير والمتصفح مغلق. التذكير يعمل بثبات عندما يكون التطبيق مفتوحًا. للتنبيهات الموثوقة والتطبيق مغلق ثبّت نسخة APK.'}</div></div>
 <div class="card"><b>النسخ الاحتياطي</b><div class="row" style="margin-top:10px"><button class="btn" onclick="exp()">تصدير</button><button class="btn alt" onclick="$('#imp').click()">استيراد</button><input id="imp" type="file" accept=".json" hidden onchange="imp(this.files[0])"></div></div>
 <button class="btn red" onclick="reset()">إعادة ضبط التطبيق</button><p class="mu" style="margin-top:12px">نهارنا v1.0</p>`}
const set=(k,v)=>{S.settings[k]=v;save();render();scheduleAll()};
function exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='nharna-backup-'+today()+'.json';a.click()}
function imp(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.tasks))throw 0;if(!confirm('سيتم استبدال بياناتك الحالية. متابعة؟'))return;S={...DEF,...d,settings:{...DEF.settings,...d.settings}};save();render();scheduleAll();toast('تم الاستيراد')}catch(e){toast('ملف غير صالح')}};r.readAsText(f)}
function reset(){if(confirm('سيتم حذف كل المهام والإعدادات نهائيًا. هل أنت متأكد؟')&&confirm('تأكيد أخير: لا يمكن التراجع.')){localStorage.removeItem(KEY);S=load();save();render();scheduleAll()}}
const NAV=[['home','الرئيسية','🏠'],['tasks','المهام','✅'],['cal','التقويم','📅'],['stats','الإحصائيات','📊'],['set','الإعدادات','⚙️']];
function render(){document.body.toggleAttribute('data-dark',!!S.settings.dark);document.documentElement.toggleAttribute('data-dark',!!S.settings.dark);
 $('#app').innerHTML={home,tasks:tasksV,cal:calV,stats:statsV,set:setV}[view]();
 $('#nav').innerHTML=NAV.map(n=>`<button class="${view===n[0]?'on':''}" onclick="view='${n[0]}';render();scrollTo(0,0)"><b>${n[2]}</b>${n[1]}</button>`).join('');
 $('#fab').style.display=view==='set'||view==='stats'?'none':''}
$('#fab').onclick=()=>form(null,view==='cal'?selDate:today());
render();scheduleAll();
