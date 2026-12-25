import {createRequire} from 'module'; const {chromium}=createRequire('/home/admin/hub/bin/site-check/')('playwright-core');
import fs from 'fs';
const U=process.argv[2]||'http://127.0.0.1:8742/', real=JSON.parse(fs.readFileSync(new URL('../words.json', import.meta.url)));
const total=real.files.reduce((n,f)=>n+f.text.trim().split('\n').length,0);
const V=real.files.filter(f=>f.path[0]==='02 Глаголы').length;
let bad=0; const ok=(c,t,x='')=>{console.log(c?'ok  ':'СБОЙ',t,x); if(!c)bad++;};
const exe=process.env.CHROME||'/usr/bin/google-chrome';
const b=await chromium.launch({executablePath:exe});
async function page(bridge, init){ const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}); if(init) await c.addInitScript(init);
  const p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); await p.route('https://script.google.com/**',bridge); await p.goto(U); return p; }
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('karty-v1')));
const fresh=r=>r.fulfill({json:{...real,ok:true}});
const T=async(name,f)=>{try{await f()}catch(e){ok(false,name,e.message.split('\n')[0])}};
await Promise.all([
T('мост молчит',async()=>{ const p=await page(()=>{}); await p.waitForSelector('.grp',{timeout:4000});
  ok(await p.locator('.grp').count()===13,'мост молчит: 13 тем сразу'); ok((await p.innerText('main')).includes('из '+total),'все карточки на месте',total);
  ok((await p.innerText('#syn')).includes('Сверяю'),'видно, что идёт сверка'); await p.screenshot({path:'/tmp/karty-test/1-home.png'});
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'нет прокрутки вбок');
  // тема на паузу
  await p.locator('.grp .md').nth(1).click(); await p.screenshot({path:'/tmp/karty-test/2-menu.png'}); await p.locator('#modal [data-m=pause]').click();
  let s=await S(p); ok(s.cols.filter(c=>c.mode==='pause').length===V,'тема «Глаголы» на паузе: все группы');
  // одна группа «знаю»
  await p.locator('.grp [data-a=fold]').first().click(); await p.locator('.sub .md').first().click(); await p.locator('#modal [data-m=known]').click();
  s=await S(p); const kn=s.cols.filter(c=>c.mode==='known'); ok(kn.length===1&&kn[0].name==='Приветствия','«Приветствия» отмечены «знаю»');
  ok((await p.innerText('main .card')).includes(String(kn[0].cards.length)),'счётчик учёл «знаю»'); await p.screenshot({path:'/tmp/karty-test/3-marked.png'});
  // отбор
  await p.click('[data-a=show][data-m=pause]'); ok(await p.locator('.sub .col').count()===V,'отбор «Пауза» показывает все'); await p.click('[data-a=show][data-m=all]');
  // учить всё: отложенные не попадают
  await p.click('[data-a=trainSel]'); await p.waitForSelector('.flash'); const off=new Set(s.cols.filter(c=>c.mode).flatMap(c=>c.cards.map(k=>k.f)));
  let leak=0,seen=new Set(); for(let i=0;i<120;i++){ const q=await p.innerText('.flash .q'); seen.add(q); if(off.has(q))leak++; await p.click('.flash'); await p.click('[data-a=yes]'); }
  ok(leak===0,'120 ответов: ни одной карточки с паузы',seen.size+' разных'); s=await S(p); ok(s.cols.flatMap(c=>c.cards).filter(k=>k.st===2).length>=50,'выученные считаются',s.cols.flatMap(c=>c.cards).filter(k=>k.st===2).length);
  // перезапуск: всё сохранилось
  await p.reload(); await p.waitForSelector('.grp'); const s2=await S(p); ok(s2.cols.filter(c=>c.mode).length===V+1&&JSON.stringify(s2.cols)===JSON.stringify(s.cols),'после перезапуска отметки и прогресс целы');
  // вернуть
  await p.locator('.grp .md').nth(1).click(); await p.locator('#modal [data-m=""]').click(); ok((await S(p)).cols.filter(c=>c.mode==='pause').length===0,'пауза снята'); ok(!p.errs.length,'ошибок в коде нет',p.errs.join()); }),
T('группа до конца',async()=>{ const p=await page(fresh); await p.waitForSelector('.grp'); await p.waitForFunction(()=>/Слова от/.test(document.getElementById('syn')?.textContent||''));
  await p.locator('.grp [data-a=fold]').nth(2).click(); await p.locator('.sub .nm',{hasText:'Порядок и доли'}).click(); await p.screenshot({path:'/tmp/karty-test/4-col.png'});
  await p.click('[data-a=trainCol]'); let n=0; await p.click('.flash'); await p.screenshot({path:'/tmp/karty-test/5-train.png'}); await p.click('[data-a=no]');
  while(n++<40&&await p.locator('.flash').count()){ await p.click('.flash'); await p.click('[data-a=yes]'); }
  await p.waitForSelector('[data-a=doneKnown]',{timeout:2000}); await p.screenshot({path:'/tmp/karty-test/6-done.png'}); await p.click('[data-a=doneKnown]'); ok((await S(p)).cols.some(c=>c.mode==='known'&&c.name==='Порядок и доли'),'в конце группы кнопка «Знаю» работает',n+' ответов');
  await p.click('[data-a=show][data-m=known]'); await p.locator('.sub .nm').first().click(); await p.click('[data-a=trainAgain]'); ok(await p.locator('.flash').count()===1,'«прогнать ещё раз» открывает уже знакомую группу'); ok(!p.errs.length,'ошибок нет',p.errs.join()); }),
T('правка на Диске',async()=>{ let j=JSON.parse(JSON.stringify(real)); const p=await page(r=>r.fulfill({json:j})); await p.waitForSelector('.grp'); await p.waitForFunction(()=>/Слова от/.test(document.getElementById('syn')?.textContent||''));
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('karty-v1'));s.cols[0].mode='pause';s.cols[0].cards[0].st=2;s.cols[0].cards[0].due=9e14;localStorage.setItem('karty-v1',JSON.stringify(s));});
  j.files[0].text+='\nnuevo [нуэ́бо];проба'; j.files[0].mod++; j.files.push({id:'x1',name:'Свежие слова.txt',path:[],mod:1,text:'uno mas;ещё один'}); await p.reload(); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('karty-v1')).cols.some(c=>c.src==='x1'));
  const s=await S(p); ok(s.cols[0].mode==='pause'&&s.cols[0].cards[0].st===2&&s.cols[0].cards.at(-1).b==='проба','файл изменился: новое слово пришло, пауза и прогресс целы'); ok((await p.innerText('main')).includes('Без темы'),'новый файл без темы виден'); }),
T('файлы пересозданы',async()=>{ let j={...real,ok:true}; const p=await page(r=>r.fulfill({json:j})); const synced=()=>p.waitForFunction(()=>/Слова от/.test(document.getElementById('syn')?.textContent||'')); await p.waitForSelector('.grp'); await synced();
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('karty-v1')); s.cols[0].cards.slice(0,5).forEach(k=>Object.assign(k,{st:2,due:9e14,iv:3,lt:1})); s.cols[1].mode='pause'; s.cols[2].mode='known'; localStorage.setItem('karty-v1',JSON.stringify(s));});
  const n=async()=>{const s=await S(p); return [s.cols.flatMap(c=>c.cards).filter(k=>k.st===2&&k.iv===3).length,s.cols.filter(c=>c.mode==='pause').length,s.cols.filter(c=>c.mode==='known').length].join()};
  const put=async files=>{ j={...j,files}; await p.reload(); await p.waitForFunction(n=>{const s=JSON.parse(localStorage.getItem('karty-v1')); return s.cols.filter(c=>c.src).map(c=>c.src).sort().join()===n;},files.map(f=>f.id).sort().join()); };
  await put(real.files.map(f=>({...f,id:'n'+f.id}))); ok(await n()==='5,1,1','файлы пересозданы: прогресс и отметки целы',await n());
  await put(real.files.slice(3)); ok(await n()==='0,0,0','файлы убраны с Диска'); await put(real.files); ok(await n()==='5,1,1','файлы вернулись: прогресс и отметки вернулись',await n());
  const L=real.files[0].text.trim().split('\n'), one=L[0], two=L[1].replace(/\[.*\]/,'[другое чтение]'), f0={...real.files[0],mod:9e14,text:[two,...L.slice(2)].join('\n')}, f5={...real.files[5],mod:9e14,text:real.files[5].text+'\n'+one};
  await put([f0,...real.files.slice(1,5),f5,...real.files.slice(6)]); await synced(); await p.waitForFunction(()=>localStorage.getItem('karty-v1').includes('другое чтение')); ok(await n()==='5,1,1','слово перенесли и поправили чтение: прогресс цел',await n());
  ok(await p.locator('.sub').count()===0,'новые темы свёрнуты'); ok(!p.errs.length,'ошибок нет',p.errs.join()); }),
T('отмена и следующая',async()=>{ const p=await page(r=>r.abort()); await p.waitForSelector('.grp'); await p.locator('.grp [data-a=fold]').nth(2).click(); await p.locator('.sub .nm',{hasText:'Порядок и доли'}).click();
  const C=async()=>JSON.stringify((await S(p)).cols.map(c=>c.cards.map(k=>[k.st,k.ok,k.err,k.lt]))); const was=await C();
  ok(await p.locator('[data-a=trainAgain],[data-a=addTo]').count()===0,'у новой группы одна главная кнопка');
  await p.click('[data-a=trainCol]'); await p.click('.flash'); const q=await p.innerText('.flash .q'); await p.click('[data-a=no]'); await p.click('[data-a=undo]'); ok(await p.innerText('.flash .q')===q&&await p.locator('[data-a=yes]').count()===1&&await C()===was,'отмена возвращает карточку и счёт');
  let i=0; while(i++<40&&await p.locator('.flash').count()){ await p.click('.flash'); await p.click('[data-a=yes]'); } await p.click('[data-a=undo]'); ok(await p.locator('.flash').count()===1,'отмена работает и на последней карточке'); await p.click('[data-a=yes]');
  await p.click('[data-a=nextGrp]'); ok((await p.innerText('header h1'))==='Дни и месяцы','«Дальше» открывает следующую группу'); ok(!p.errs.length,'ошибок нет',p.errs.join()); }),
T('озвучка',async()=>{ const p=await page(r=>r.abort(),()=>{ window.said=[]; window.SpeechSynthesisUtterance=function(t){this.text=t}; Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(u){said.push([u.text,u.lang,u.voice&&u.voice.lang])},getVoices:()=>window.V||[{lang:'ru-RU'},{lang:'es-ES'},{lang:'es-US'}]}}); });
  await p.waitForSelector('.grp'); await p.click('[data-a=set]'); await p.click('[data-a=auto][data-v="1"]'); await p.click('[data-a=back]'); await p.click('[data-a=trainSel]'); await p.click('.flash'); let s=await p.evaluate(()=>said);
  ok(s.length===1&&!/[а-я\[]/i.test(s[0][0])&&s[0][1]==='es-MX'&&s[0][2]==='es-US','читает испанское слово американским голосом',JSON.stringify(s[0]));
  await p.click('[data-a=back]'); await p.locator('.grp [data-a=fold]').nth(3).click(); await p.locator('.sub .nm',{hasText:'Описание дома'}).click(); await p.click('[data-a=trainCol]'); for(let i=0;i<6;i++){ await p.click('.flash'); await p.click('[data-a=yes]'); }
  s=(await p.evaluate(()=>said)).slice(1).map(x=>x[0]); ok(s.length===6&&s.some(x=>/^(\S+)o, \1a$/.test(x))&&!s.some(x=>x.includes('/')),'дробь вслух не читается',s[0]);
  await p.evaluate(()=>{V=[{lang:'ru-RU'}]}); await p.click('[data-a=say]'); ok(/нет голоса/.test(await p.innerText('#toast')),'нет голоса: приложение говорит об этом'); }),
T('резервная копия',async()=>{ const p=await page(r=>r.abort()); await p.waitForSelector('.grp'); const X='"><img src=x onerror="window.hak=1">';
  const s=await S(p); s.cols[0].mode='known'; s.cols[1].cards[0].st=1; const good=JSON.stringify(s); s.cols[2].id=X; s.cols[2].mode=X; s.cols[1].cards[0].err=X; s.cols[1].cards[0].id=X; s.set.win=X; s.set.lang=X; s.drive.url='https://zlo.example/';
  const put=async x=>{ await p.click('[data-a=set]'); await p.setInputFiles('#bf',{name:'k.json',mimeType:'application/json',buffer:Buffer.from(x)}); await p.click('#yes'); await p.waitForSelector('.grp'); };
  await put(good); let r=await S(p); const C=x=>JSON.stringify(x,(k,v)=>k==='_c'?undefined:v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v); ok(C(r.cols)===C(JSON.parse(good).cols),'копия восстанавливается без потерь');
  await put(JSON.stringify(s)); await p.locator('.grp [data-a=fold]').first().click(); await p.locator('.sub .nm').nth(1).click(); await p.click('[data-a=back]'); await p.click('[data-a=set]'); r=await S(p);
  ok(!(await p.evaluate(()=>window.hak))&&!JSON.stringify(r).includes('zlo.example')&&r.set.win===10&&!p.errs.length,'подменённая копия код не запускает',p.errs.join()); }),
T('мост упал',async()=>{ const p=await page(r=>r.abort()); await p.waitForFunction(()=>/не вышло/.test(document.getElementById('syn')?.textContent||'')); ok(await p.locator('.grp').count()===13,'мост упал: слова есть, причина написана',await p.innerText('#syn')); }),
T('отправка числа',async()=>{ const L='https://inrormzsa-ops.github.io/karty/', c=await b.newContext({serviceWorkers:'block'}), p=await c.newPage(), got=[]; let net=true;
  await p.route('https://script.google.com/**',r=>r.abort()); await p.route(L+'**',async r=>{ const f=new URL(r.request().url()).pathname.replace('/karty/','')||'index.html'; const u=new URL('../'+f,import.meta.url); fs.existsSync(u)?r.fulfill({path:u.pathname}):r.fulfill({status:404}); });
  // подмена fetch, не route: отправка при закрытии страницы обходит route и ушла бы в живую форму
  await p.exposeFunction('sent_',x=>{ if(!net) return false; got.push(JSON.parse(new URLSearchParams(x).get('entry.828798247'))); return true; });
  await p.addInitScript(()=>{ const f=window.fetch; window.fetch=(u,o)=>String(u).includes('docs.google.com')?window.sent_(String(o.body)).then(y=>{ if(!y) throw new TypeError('нет сети'); return new Response(''); }):f(u,o); });
  await p.goto(L); await p.waitForSelector('.grp'); await p.waitForTimeout(4500); ok(got.length===0,'пустой браузер молчит');
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('karty-v1')); s.cols[0].cards.slice(0,5).forEach(k=>Object.assign(k,{st:2,due:9e14,iv:3,lt:Date.now()})); s.cols[1].mode='known'; Object.assign(s.cols[1],{path:['Тайна'],file:'Личное.txt'}); localStorage.setItem('karty-v1',JSON.stringify(s));});
  net=false; await p.reload(); await p.waitForTimeout(4500); ok(got.length===0,'без сети не отправлено'); net=true; await p.reload(); await p.waitForTimeout(4500);
  const k=(await S(p)).cols[1].cards.length, g=got[0]||{}; ok(got.length>=1&&new Set(got.map(x=>x.id)).size===1&&g.l===5+k&&g.n===total&&g.m===1&&Object.values(g.days).join()==='5'&&g.g['01/1'][0]===5,'счёт ушёл при открытии, повторил после сбоя сети',JSON.stringify(g));
  ok(!/[а-яё]/i.test(JSON.stringify(g))&&!!g.g['x/x'],'слова и названия без номера не уходят'); const n0=got.length; await p.reload(); await p.waitForTimeout(4500); ok(got.length===n0,'без перемен второй раз не шлёт'); await c.close(); }),
T('старые данные',async()=>{ const p=await page(r=>r.abort(),()=>{ if(!localStorage.getItem('karty-v1')) localStorage.setItem('karty-v1',JSON.stringify({cols:[{id:'my',name:'Моя',cards:[{id:'a',f:'q',b:'w',st:2,ok:0,err:0,due:0,iv:1}]}],set:{win:10,need:2,dir:'fb',autoHard:2,lang:'en-US'},last:[],drive:{url:'',last:0,root:''},fold:[]})); }); await p.waitForSelector('.grp');
  const s=await S(p); ok(s.cols[0].id==='my'&&s.cols[0].cards[0].st===2&&s.cols.length===real.files.length+1,'свои старые коллекции не тронуты'); ok(s.set.lang==='es-MX','озвучка испанская, как чтение в словаре'); }),
]);
const uniq=new Set(real.files.flatMap(f=>f.text.trim().split('\n').map(l=>l.split(';')[0]))); ok(uniq.size===total,'повторов в словаре нет'); ok(real.files.every(f=>f.text.trim().split('\n').every(l=>/^[^;]+ \[[^\]]+\];.+/.test(l))),'у каждого слова есть чтение и перевод');
await b.close(); console.log(bad?'СБОЕВ '+bad:'ВСЁ ПРОШЛО'); process.exit(bad?1:0);
