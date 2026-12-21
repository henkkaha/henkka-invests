(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const glyphs={
calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',
eye:'<path d="M2 12s3.4-7 10-7 10 7 10 7-3.4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
off:'<path d="m3 3 18 18M10 5q8-1 12 7l-3 4M6 6l-4 6q6 10 15 6M10 10a3 3 0 0 0 4 4"/>',
sync:'<path d="M21 10a9 9 0 0 0-15-5L3 8m0-5v5h5m-5 6a9 9 0 0 0 15 5l3-3m0 5v-5h-5"/>',
pos:'<path d="m2 17 7-7 4 4 9-9m-6 0h6v6"/>',
neg:'<path d="m2 7 7 7 4-4 9 9m-6 0h6v-6"/>',
info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.5"/>',
search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
download:'<path d="M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',
file:'<path d="M14 2H5v20h14V7zm0 0v5h5M8 12h8M8 16h6"/>',
folder:'<path d="M3 5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11H3Z"/>'
};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[k]+'</svg>';
$$('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const esc=v=>String(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const fmt=[0,1,2,3,4].map(places=>new Intl.NumberFormat('fi-FI',{minimumFractionDigits:places,maximumFractionDigits:places}));
const num=(n,p=2)=>fmt[p].format(n),rounded=n=>Math.round(n*100)/100;
const sgn=n=>n>0?'+':n<0?'−':'',clr=n=>n>0?'plus':n<0?'minus':'';
const pct=(n,signed=false)=>n==null?'—':(signed?sgn(rounded(n*100)):'')+num(Math.abs(n*100))+' %';
const fi=(iso,year=true)=>{const [y,m,d]=iso.split('-');return +d+'.'+(+m)+'.'+(year?y:'')};
const sec=s=>s.symbol==='CASH'?'Käteinen':s.symbol;
const when=iso=>Date.parse(iso+'T00:00:00Z');
let data=window.INITIAL||window.DEMO, series,idx,now,from,hidden=false,mode='total',range='all',group='assets',sort='value',dir=-1,limit=8,focusX=null;
const money=(n,signed=false,dec=2)=>n==null?'—':hidden?'•••• €':(signed?sgn(rounded(n)):n<0?'−':'')+num(Math.abs(n),dec)+' €';
const mask=v=>hidden?'••••':v;
const change=i=>!i?null:rounded(series[i].total-series[i-1].total-series[i].flow);
const daily=i=>!i?null:change(i)/series[i-1].total;
const amount=(a,b)=>rounded(series[b].total-series[a].total-net(a,b));
function net(a,b){return rounded(series.slice(a+1,b+1).reduce((t,d)=>t+d.flow,0))}
function rate(a,b){let v=1;for(let i=a+1;i<=b;i++)v*=1+daily(i);return v-1}
const rel=h=>h.change==null||h.value===h.change?null:h.change/(h.value-h.change);
const pair=(n,p)=>'<span class="'+clr(n)+'">'+money(n,true)+' · '+pct(p,true)+'</span>';
const paths=Array.from({length:34},(_,i)=>'<path d="M 60 '+(85+i*4)+' C 310 '+(120+i*4)+', 365 '+(-38+i*6)+', 560 '+(62+i*3.25)+' S 779 '+(13+i*2.5)+', 940 '+(-140+i*6.2)+'"/>').join('');
$('.mesh').innerHTML='<svg viewBox="0 0 850 345" preserveAspectRatio="none" fill="none" stroke="#88c59a" stroke-width=".66" stroke-opacity=".58">'+paths+'</svg>';
const rangeList=[['day','1 pv'],['wk','1 vk'],['mo','1 kk'],['q','3 kk'],['yr','1 v'],['all','Kaikki']];
function startIndex(r){
  if(r==='day')return Math.max(0,idx-1);
  if(r==='all')return 0;
  let d=new Date(when(now.date));
  if(r==='wk')d.setUTCDate(d.getUTCDate()-7);
  else {const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-({mo:1,q:3,yr:12}[r]));const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(last,day))}
  let i=idx;while(i>0&&when(series[i].date)>d.getTime())i--;return i;
}
function hero(){
  from=startIndex(range);
  const c=change(idx), d=daily(idx), r=rate(from,idx);
  $('#totalLabel').textContent=mode==='total'?'Salkun arvo':'Jakson tuotto';
  $('#total').innerHTML=mode==='total'?mask(num(now.total))+' <span>€</span>':idx===from?'—':sgn(rounded(r*100))+num(Math.abs(r*100))+' <span>%</span>';
  $('#day').innerHTML=c==null?'<span class="unit">'+(now.baseline?'Lähtöarvio':'Ensimmäinen päätös')+' · '+fi(now.date)+'</span>':
    '<span class="pill '+clr(c)+'">'+(c?'<i data-i>'+icon(c>0?'pos':'neg')+'</i>':'')+pct(d,true)+'</span><span class="move">'+money(c,true)+'</span><span class="unit">päivän muutos</span>';
  $$('#mode button').forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode));
  $('#ranges').innerHTML=rangeList.map(([key,label])=>'<button aria-pressed="'+(range===key)+'" data-r="'+key+'" '+(!idx&&key!=='all'?'disabled':'')+'>'+label+'</button>').join('');
  const n=amount(from,idx);
  $('#period').innerHTML=!idx?fi(now.date):'<span>'+(from===0?'Alusta':fi(series[from].date,false)+'–'+fi(now.date,false))+'</span> <b class="'+clr(n)+'">'+money(n,true)+' · '+pct(r,true)+'</b>';
  draw();
}
$('#ranges').onclick=e=>{if(e.target.dataset.r){range=e.target.dataset.r;hero()}};
$('#mode').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;hero()}};
function axis(v,step){
  if(mode==='return')return num(v,step<.01?3:step<.1?2:step<1?1:step%1===0?0:1)+' %';
  if(hidden)return '';
  if(Math.abs(v)>=1e6&&step>=1000)return num(v/1e6,step>=10000&&step%10000===0?2:step%1000===0?3:4)+' M€';
  if(Math.abs(v)>=10000&&step>=100)return num(v/1000,step>=1000?0:1)+' t€';
  return num(v,step<1?2:0)+' €';
}
const plot=$('#plot');
let points=[],chart={};
function stop(){focusX=null;$('#cursor').hidden=true;$('#tip').hidden=true}
function draw(){
  if(!now)return;
  stop();let cumulative=1;
  const rows=series.slice(from,idx+1),val=rows.map((d,i)=>{if(i)cumulative*=1+daily(i+from);return mode==='total'?d.total:(cumulative-1)*100});
  const w=plot.clientWidth,h=plot.clientHeight;
  if(!w||!h)return;
  let mn=Math.min(...val),mx=Math.max(...val);
  const delta=Math.max(mx-mn,mode==='total'?Math.max(.05,mx*.001):.04);
  const bits=delta/3.5,base=10**Math.floor(Math.log10(bits)),step=[1,2,2.5,3,4,5,6,8,10].find(s=>s*base>=bits)*base;
  let lo=Math.floor(mn/step)*step,hi=Math.ceil(mx/step)*step;
  if(mn-lo<delta*.065)lo-=step;
  if(hi-mx<delta*.075)hi+=step;
  if(hi===lo)hi=lo+step;
  const labels=[];for(let i=0;i<=Math.round((hi-lo)/step);i++)labels.push(+((lo+i*step).toFixed(7)));
  const left=w<470?6:9,right=hidden&&mode==='total'?8:Math.max(...labels.map(v=>axis(v,step).length))*6.6+(w<470?11:18),xMax=w-right,yMax=h-36,top=13;
  const x=i=>rows.length===1?(left+xMax)/2:left+(xMax-left)*i/(rows.length-1);
  const y=v=>yMax-(yMax-top)*(v-lo)/(hi-lo);
  chart={w,h,left,xMax,yMax,top};points=rows.map((d,i)=>({x:x(i),y:y(val[i]),row:d,i:i+from,v:val[i]}));
  plot.setAttribute('aria-valuemin',from);plot.setAttribute('aria-valuemax',idx);plot.setAttribute('aria-valuenow',idx);plot.setAttribute('aria-valuetext',fi(now.date)+' '+(mode==='total'?money(now.total):pct(val.at(-1)/100,true)));
  const line=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ');
  let svg='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bffb78" stop-opacity=".3"/><stop offset="1" stop-color="#aeea73" stop-opacity=".01"/></linearGradient></defs>';
  for(const v of labels){let py=y(v);svg+='<path d="M'+left+' '+py+'H'+xMax+'" stroke="#baddcb" stroke-opacity=".18" stroke-dasharray="3 5"/><text x="'+(w-1)+'" y="'+(py+4)+'" text-anchor="end">'+axis(v,step)+'</text>'}
  const tickCount=Math.min(rows.length,Math.max(2,Math.floor((xMax-left)/68)+1));
  for(let i=0;i<tickCount;i++){
    const p=points[Math.round((points.length-1)*i/Math.max(1,tickCount-1))],first=i===0&&tickCount>1;
    svg+='<text x="'+(first?p.x-1:p.x)+'" y="'+(h-10)+'" text-anchor="'+(first?'start':i===tickCount-1&&right<20?'end':'middle')+'">'+fi(p.row.date,false)+'</text>'
  }
  const last=points.at(-1);
  if(points.length>1){
    svg+='<path d="'+line+' L'+last.x+' '+yMax+' L'+points[0].x+' '+yMax+' Z" fill="url(#fade)"/><path d="'+line+'" stroke="#c1fb7c" fill="none" stroke-width="'+(points.length<40?3:2.4)+'" stroke-linecap="round" stroke-linejoin="round"/>';
    if(points.length<16)for(const p of points.slice(0,-1)){svg+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4.3" stroke="#c4fc82" fill="#184338" stroke-width="2.5"/>'}
  }
  svg+='<path d="M'+last.x+' '+last.y+'V'+yMax+'" stroke="#c1fb7c" stroke-opacity=".5" stroke-dasharray="3 4"/><circle cx="'+last.x+'" cy="'+last.y+'" r="12" fill="#c1fb7c" opacity=".18"/><circle cx="'+last.x+'" cy="'+last.y+'" r="6" fill="#c1fb7c" stroke="#184738" stroke-width="2.4"/></svg>';
  $('#drawing').innerHTML=svg;
}
function inspect(n){
  focusX=Math.max(0,Math.min(points.length-1,n));const p=points[focusX],d=p.row,t=$('#tip'),c=$('#cursor');
  plot.setAttribute('aria-valuenow',p.i);plot.setAttribute('aria-valuetext',fi(d.date)+' '+(mode==='total'?money(d.total):pct(p.v/100,true)));
  t.innerHTML='<small>'+fi(d.date)+(d.baseline?' · Lähtöarvio':'')+'</small><strong>'+money(d.total)+'</strong>'+(mode==='return'?'Jakso '+pct(p.v/100,true)+'<br>':'')+(p.i?pair(change(p.i),daily(p.i)):'');
  t.hidden=false;c.hidden=false;
  c.style.cssText='left:'+p.x+'px;top:'+p.y+'px;--offset:'+(chart.top-p.y)+'px;--bottom:'+(p.y-chart.yMax)+'px';
  t.style.left=Math.max(0,Math.min(chart.w-t.offsetWidth,p.x>chart.w/2?p.x-t.offsetWidth-18:p.x+18))+'px';
  t.style.top=Math.max(0,Math.min(chart.yMax-t.offsetHeight,p.y-t.offsetHeight/2))+'px';
}
function pointAt(e){if(!points.length)return;const x=e.clientX-plot.getBoundingClientRect().left;inspect(Math.round((x-chart.left)/(chart.xMax-chart.left)*(points.length-1)))}
plot.onpointermove=plot.onpointerdown=pointAt;plot.onpointerleave=plot.onblur=stop;
plot.onkeydown=e=>{if(e.key==='Escape')stop();if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();inspect(e.key==='Home'?0:e.key==='End'?idx-from:(focusX??idx-from)+(e.key==='ArrowLeft'?-1:1))}};
document.addEventListener('pointerdown',e=>{if(!plot.contains(e.target))stop()});
const colors=['#174e41','#9ad45c','#70c6bd','#8c9bef','#f4be68','#cdd6d1'];
function allocation(){
  const sorted=[...now.holdings].sort((a,b)=>b.value-a.value);const count=sorted.filter(h=>h.symbol!=='CASH').length;
  let items=[],center=count,sub='arvopaperia';
  if(group==='assets'){
    let top=sorted.slice(0,sorted.length>6?5:6);
    items=top.map(h=>[sec(h),h.value,h]);
    if(sorted.length>6)items.push(['Muut',rounded(now.total-top.reduce((t,h)=>t+h.value,0)),null]);
  }else if(group==='accounts'){
    items=(now.accounts||[]).map((value,i)=>[['Sijoitusvakuutukset','AOT ja suora säilytys','Osakesäästötili'][i],value]);center=5;sub='sijoitustiliä';
  }else if(group==='banks'){items=[['OP',now.op],['Nordnet',now.nn]];center=2;sub='pankkia'}
  else{items=['USD','EUR'].map(code=>[code,rounded(sorted.filter(h=>h.currency===code).reduce((a,b)=>a+b.value,0))]).filter(t=>t[1]>0);center=items.length;sub=items.length===1?'valuutta':'valuuttaa'}
  $('#typeLabel').textContent=$('#type').selectedOptions[0].textContent;
  const ring=$('#ring'),label=$('#ringLabel'),legend=$('#legend');
  if(!items.length||items.some(x=>x[1]<0)){ring.innerHTML=legend.innerHTML='';label.textContent='Erittely ei ole saatavilla';return}
  let frac=0,svg='<svg viewBox="0 0 226 226" aria-hidden="true"><circle cx="113" cy="113" r="110" stroke="#e9ede9" stroke-width="1" fill="none"/>';
  items.forEach((item,i)=>{
    const part=item[1]/now.total,offset=Math.min(.0027,part*.08),a=2*Math.PI*(frac+offset)-Math.PI/2,b=2*Math.PI*(frac+part-offset)-Math.PI/2;
    frac+=part;
    if(!part)return;
    const pos=t=>[113+87*Math.cos(t),113+87*Math.sin(t)].join(' ');
    svg+='<path data-n="'+i+'" d="M'+pos(a)+' A87 87 0 '+(part-2*offset>.5?1:0)+' 1 '+pos(b)+'" fill="none" stroke="'+colors[i]+'" stroke-width="32"/>';
  });
  ring.innerHTML=svg+'</svg>';
  legend.innerHTML=items.map(([name,value,holding],i)=>'<button data-n="'+i+'" class="legendRow '+(group==='assets'?'':'double')+'" aria-label="'+esc(name)+', '+money(value)+', '+pct(value/now.total)+'"><span class="dot" style="background:'+colors[i]+'"></span><span>'+esc(name)+(holding&&holding.name.toLowerCase()!==name.toLowerCase()?'<small>'+esc(holding.name)+'</small>':'')+(group!=='assets'?'<em>'+money(value)+'</em>':'')+'</span><b>'+pct(value/now.total)+'</b></button>').join('');
  const focus=n=>{
    const item=items[n];
    label.innerHTML=item?'<b class="percent">'+pct(item[1]/now.total)+'</b>'+money(item[1],false,0):'<b>'+center+'</b>'+sub;
    $$('#ring path').forEach(p=>{p.style.opacity=!item||+p.dataset.n===n?1:.45;p.style.strokeWidth=+p.dataset.n===n?37:32});
    $$('#legend button').forEach(b=>b.classList.toggle('lit',+b.dataset.n===n));
  };
  focus(-1);
  $$('.allocation [data-n]').forEach(el=>{
    const i=+el.dataset.n;el.onpointerenter=el.onfocus=()=>focus(i);el.onpointerleave=el.onblur=()=>focus(-1);
    el.onclick=()=>{const item=items[i];if(item[2])return instrument(item[2]);if(group==='assets')return breakdown('Muut omistukset',sorted.slice(5).map(x=>[sec(x),x.value]));if(group==='currency')return breakdown('Noteerausvaluutta '+item[0],sorted.filter(h=>h.currency===item[0]).map(h=>[sec(h),h.value]));return breakdown(item[0],[[fi(now.date),item[1]]],group==='accounts'?'Osuus viiden sijoitustilin yhteenlasketusta arvosta.':'Sisältää sijoituskäteisen.')};
  });
}
$('#type').onchange=e=>{group=e.target.value;allocation()};
function banks(){
  $('#banks').innerHTML=['op','nn'].map((k,i)=>{
    const val=now[k],p=val/now.total,c=idx?rounded(val-series[idx-1][k]):null;
    return '<div class="bank"><div class="bankHeading"><span class="bankLogo '+k+'" aria-hidden="true">'+(i?'N':'OP')+'</span><b>'+(i?'Nordnet':'OP')+'</b><b class="bankSum">'+money(val)+'</b></div><div class="progress"><div style="width:'+Math.max(0,p*100)+'%;--track:'+(i?'#293b38':'#f77c38')+'"></div></div><div class="row"><span>'+pct(p)+'</span><span class="'+clr(c)+'">'+(c===null?'Lähtöarvio':money(c,true)+' päivän aikana')+'</span></div></div>'
  }).join('');
  $('#flow').textContent=money(net(0,idx),true);$('#gain').innerHTML=idx?pair(amount(0,idx),rate(0,idx)):'—';
}
function heatmap(){
  const target=$('#map');target.replaceChildren();
  const assets=now.holdings.filter(a=>a.symbol!=='CASH'&&a.value>0).sort((a,b)=>b.value-a.value);
  const W=target.clientWidth,H=target.clientHeight;
  const create=(x,y,w,h,row)=>{
    const b=document.createElement('button'),r=rel(row),label=sec(row),v=r==null?'—':pct(r,true);
    const [bg,ink]=r==null||r===0?['#e3e9e4','#4a6053']:r>0?
      r>.019?['#207b5f','white']:r>.011?['#4ba882','#082c22']:r>.006?['#8bd6af','#103b2e']:r>.002?['#a8e3c2','#174536']:['#c4ebd0','#164433']:
      r<-.035?['#ce5b56','white']:r<-.014?['#f39788','#642824']:r<-.007?['#f8b6a6','#692927']:['#fad5ca','#652c23'];
    const size=Math.max(12,Math.min(w/(label.length*.76+1),h/3,Math.max(14,Math.sqrt(w*h)/7.6),30));
    b.className='tile';b.style.cssText='left:'+(x+2)+'px;top:'+(y+2)+'px;width:'+Math.max(0,w-4)+'px;height:'+Math.max(0,h-4)+'px;background:'+bg+';color:'+ink+';font-size:'+size+'px';
    b.innerHTML=(w>label.length*7+6&&h>=22?'<b>'+esc(label)+'</b>':'')+(h>=46&&w>=56?'<span>'+v+'</span>':'');
    b.title=label+' · '+v+' · '+money(row.value);b.setAttribute('aria-label',b.title);b.onclick=()=>instrument(row);
    target.appendChild(b);
  };
  function layout(items,x,y,w,h){
    if(!items.length)return;if(items.length===1)return create(x,y,w,h,items[0]);
    const total=items.reduce((s,a)=>s+a.value,0);
    let sum=items[0].value,i=1;
    while(i<items.length-1&&Math.abs(sum+items[i].value-total/2)<Math.abs(sum-total/2)){sum+=items[i].value;i++}
    const cut=sum/total;
    if(w>=h){layout(items.slice(0,i),x,y,w*cut,h);layout(items.slice(i),x+w*cut,y,w*(1-cut),h)}
    else {layout(items.slice(0,i),x,y,w,h*cut);layout(items.slice(i),x,y+h*cut,w,h*(1-cut))}
  }
  if(assets.length)layout(assets,0,0,W,H);else target.textContent='Ei arvopapereita.';
}
const columns=[['symbol','Arvopaperi'],['qty','Määrä'],['price','Päätöskurssi'],['value','Arvo'],['change','Muutos'],['rel','Muutos %'],['share','Paino']];
function table(){
  $('#assets thead tr').innerHTML=columns.map(([key,title])=>'<th '+(key===sort?'aria-sort="'+(dir<0?'descending':'ascending')+'"':'')+'><button data-sort="'+key+'">'+title+(key===sort?'<i data-i>'+icon(dir<0?'down':'up')+'</i>':'')+'</button></th>').join('');
  const query=$('#query').value.toLowerCase().trim();
  const rows=now.holdings.filter(h=>(sec(h)+' '+h.name+' '+h.symbol).toLowerCase().includes(query));
  const get=h=>sort==='rel'?rel(h):sort==='share'?h.value/now.total:sort==='symbol'?sec(h):h[sort];
  rows.sort((a,b)=>{let l=get(a),r=get(b);return l==null?r==null?0:1:r==null?-1:dir*(typeof l==='string'?l.localeCompare(r,'fi'):l-r)});
  $('#empty').hidden=!!rows.length;
  $('#count').textContent=now.holdings.filter(h=>h.symbol!=='CASH').length+' + käteinen';
  $('#assets tbody').innerHTML=rows.map((h,i)=>{
    const cash=h.symbol==='CASH',p=h.value/now.total;
    return '<tr><td><button data-asset="'+i+'"><b>'+esc(sec(h))+'</b><small>'+esc(h.name)+'</small></button></td><td>'+(cash?'—':mask(num(h.qty,Number.isInteger(h.qty)?0:4)))+'</td><td>'+(cash?'—':num(h.price,rounded(h.price)===h.price?2:4)+' '+h.currency)+'</td><td><b>'+money(h.value)+'</b></td><td class="'+clr(h.change)+'">'+money(h.change,true)+'</td><td class="'+clr(h.change)+'">'+pct(rel(h),true)+'</td><td>'+pct(p)+'<span class="tinybar"><i style="width:'+Math.min(100,Math.max(0,p*100))+'%"></i></span></td></tr>'
  }).join('');
  $$('#assets [data-asset]').forEach(b=>b.onclick=()=>instrument(rows[+b.dataset.asset]));
}
$('#assets thead').onclick=e=>{let key=e.target.closest('button')?.dataset.sort;if(!key)return;dir=key===sort?-dir:key==='symbol'?1:-1;sort=key;table()};
$('#query').oninput=table;
function history(){
  const rows=series.slice(-limit).reverse();
  $('#history tbody').innerHTML=rows.map((d,k)=>{
    const i=series.length-1-k;
    return '<tr><td><button data-index="'+i+'"><b>'+fi(d.date)+'</b>'+(d.baseline?'<small>Lähtöarvio</small>':'')+'</button></td><td>'+money(d.op)+'</td><td>'+money(d.nn)+'</td><td>'+money(d.flow,true)+'</td><td><b>'+money(d.total)+'</b></td><td class="'+clr(change(i))+'">'+money(change(i),true)+'</td><td class="'+clr(change(i))+'">'+pct(daily(i),true)+'</td></tr>'
  }).join('');
  $('#more').hidden=limit>=series.length;
}
$('#history tbody').onclick=e=>{const target=e.target.closest('button');if(target)showDate(+target.dataset.index)};
$('#more').onclick=()=>{limit+=30;history()};
$('#export').onclick=()=>{
  if(hidden)return notify('Näytä summat ennen vientiä.');
  const fiValue=n=>n===null?'':n.toFixed(2).replace('.',',');
  const csv=['Päivä;OP EUR;Nordnet EUR;Nettosiirrot EUR;Salkku EUR;Muutos EUR;Tuotto %;Havainto',...series.map((d,i)=>[d.date,...[d.op,d.nn,d.flow,d.total,change(i),i?daily(i)*100:null].map(fiValue),d.baseline?'Lähtöarvio':'Päätös'].join(';'))].join('\r\n');
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.href=url;a.download='Salkku-'+series.at(-1).date+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
const dialog=$('#dialog');
function popup(title,body){$('#modalHeading').textContent=title;$('#contents').innerHTML=body;if(!dialog.open)dialog.showModal()}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()};
const stat=(key,v)=>'<div class="sumrow"><span>'+key+'</span><b>'+v+'</b></div>';
function breakdown(title,items,desc=''){
  popup(title,'<div class="details">'+items.map(([name,v])=>stat(esc(name),money(v)+' · '+pct(v/now.total))).join('')+'</div>'+(desc?'<p>'+esc(desc)+'</p>':''));
}
function instrument(item){
  const cash=item.symbol==='CASH';
  const values=series.slice(0,idx+1).map(d=>d.holdings.find(h=>h.symbol===item.symbol)?.value);
  let mini='';
  if(idx&&values.every(Number.isFinite)&&!hidden){
    const lo=Math.min(...values),hi=Math.max(...values);
    const points=values.map((v,i)=>[5+i/idx*350,hi===lo?48:85-((v-lo)/(hi-lo))*73]);
    mini='<div id="mini"><svg viewBox="0 0 360 102" role="img" aria-label="Omistuksen euroarvon kehitys"><path d="M5 92H355" stroke="#e1e9e3"/><polyline points="'+points.map(p=>p.join(',')).join(' ')+'" stroke="#2c8873" stroke-width="2.5" stroke-linejoin="round" fill="none"/>'+(points.length<=15?points.map(p=>'<circle fill="#146b53" cx="'+p[0]+'" cy="'+p[1]+'" r="3.5"/>').join(''):'')+'</svg><div class="row meta"><span>'+fi(series[0].date)+'</span><span>'+fi(now.date)+'</span></div></div>';
  }
  popup(sec(item),'<div class="details"><div><div class="meta">'+esc(item.name)+' · '+fi(now.date)+'</div><div class="large">'+money(item.value)+'</div></div>'+mini+stat('Paino salkussa',pct(item.value/now.total))+(cash?'':stat('Määrä',mask(num(item.qty,Number.isInteger(item.qty)?0:4)+' kpl'))+stat('Päätöskurssi',num(item.price,rounded(item.price)===item.price?2:4)+' '+item.currency))+stat('Päivämuutos',item.change===null?'—':pair(item.change,rel(item)))+'</div>'+(cash&&data.estimatedCash?'<p>Nordnetin käteisosuus on arvioitu ostovoimasta.</p>':''));
}
function calc(){
  popup('Laskentaperusteet','<p>'+ (data.demo?'Tämä on kuvitteellinen esimerkkisalkku. ':'')+'Arvot ovat arvioita ennen henkilökohtaisia veroja. Mukana ovat vain omat sijoitukset ja sijoituskäteinen.'+(data.estimatedCash?' Nordnetin käteinen on arvioitu ostovoimasta.':'')+'</p>'+
  '<p>'+(series[0].baseline?fi(series[0].date)+' on '+(data.demo?'vertailun lähtöarvo.':(series[1]?fi(series[1].date)+' omistusmäärillä laskettu lähtöarvio.':'lähtöarvio.')):'')+' Kuvaajassa on yksi piste kutakin havaintoa kohden. Pörssin kiinniolopäiville ei lisätä havaintoja.</p>'+
  '<p>Päivämuutoksesta on vähennetty ulkoiset nettosiirrot. Jakson euromääräinen tuotto on päivämuutosten summa. Prosenttituotto kertyy kertomalla päivittäiset tuottokertoimet keskenään.</p>'+
  '<p>Pankkien luvut kuvaavat saldomuutosta siirtoineen. Omistuksen päivämuutos näytetään euroissa vain, kun kappalemäärä on vertailukelpoinen. Valuuttajakauma perustuu noteerausvaluuttaan.</p>'+
  stat('USD / EUR · '+fi(now.date),num(now.fx,4))+stat('Alkuarvio',money(series[0].total)));
}
$('#showCalc').onclick=$('#footerCalc').onclick=calc;
let timer;function notify(msg){clearTimeout(timer);$('#message').textContent=msg;$('#message').hidden=false;timer=setTimeout(()=>$('#message').hidden=true,4500)}
function render(){
  now=series[idx];
  $('#currentDate').textContent=fi(now.date);$('#date').value=String(idx);
  $('#demoNotice').hidden=!data.demo;
  $('#note').textContent=data.demo?'Kuvitteelliset esimerkkitiedot.':'Arvio ennen veroja.'+(data.estimatedCash?' Nordnetin käteinen on arvioitu ostovoimasta.':'');
  if(watchFolder)$('#note').textContent+=' Seurantakansio on yhdistetty.';
  hero();allocation();banks();heatmap();table();history();
}
function load(d){
  data=d;series=d.series;idx=series.length-1;limit=8;range='all';$('#query').value='';
  $('#date').innerHTML=series.map((d,i)=>'<option value="'+i+'">'+fi(d.date)+(d.baseline?' · Lähtöarvio':'')+'</option>').reverse().join('');
  render();
}
function showDate(i){idx=i;range='all';render();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
$('#date').onchange=e=>showDate(+e.target.value);
$('#privacy').onclick=()=>{
  hidden=!hidden;
  const b=$('#privacy'),txt=hidden?'Näytä summat':'Piilota summat';
  b.title=txt;b.setAttribute('aria-label',txt);b.setAttribute('aria-pressed',String(hidden));b.innerHTML='<i data-i>'+icon(hidden?'off':'eye')+'</i>';
  $('#export').disabled=hidden;render();
};
let activeNav;
function navigate(){
  let current='yleiskuva';
  for(const s of ['omistukset','historia'])if($('#'+s).getBoundingClientRect().top<$('header').offsetHeight+90)current=s;
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-4)current='historia';
  if(current!==activeNav){$$('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+current));activeNav=current}
}
window.addEventListener('scroll',navigate,{passive:true});
let watchFolder=null,sourceStamp='',watchTimer,busy=false,watchError='';
const folderOk='showDirectoryPicker' in window&&window.isSecureContext;
const err=message=>{if($('#importError')&&dialog.open)$('#importError').textContent=message;else notify(message)};
function dataPanel(){
  popup('Päivitä tiedot',
   '<p>'+(data.demo?'Nyt näkyy kuvitteellinen esimerkkisalkku.':'Viimeisin päätös on '+fi(series.at(-1).date)+'.')+' Valitse uusin Salkku-YYYY-MM-DD.json. Tiedosto sisältää koko historian.</p>'+
   '<button class="action primary" id="choose">'+icon('file')+'Valitse JSON-tiedosto</button><input id="file" type="file" accept=".json,application/json" hidden>'+
   (folderOk?'<button class="action" id="linkFolder">'+icon('folder')+(watchFolder?'Katkaise kansioseuranta':'Yhdistä seurantakansio')+'</button><p>'+(watchFolder?'Kansio on yhdistetty. Uusimmat päätökset luetaan minuutin välein tämän sivun ollessa auki.':'Valitse tietokoneelle synkronoitu Seurannan tiedot -kansio. Avoin sivu tarkistaa uudet tiedostot minuutin välein.')+'</p>':'<p>Kansioseuranta on käytettävissä työpöytäselaimessa, joka tukee kansioiden avaamista.</p>')+
   (window.REPORT_FOLDER?'<a class="action" href="'+esc(window.REPORT_FOLDER)+'" target="_blank" rel="noopener noreferrer">Avaa Seurannan tiedot Drivessa</a>':'')+
   (!data.demo&&window.DEMO?'<button class="action" id="resetDemo">Palaa esimerkkisalkkuun</button>':'')+
   '<div id="importError" role="alert"></div><p class="meta">Tiedot käsitellään vain tässä välilehdessä. Uudelleenlataus palauttaa alkuperäisen näkymän ja katkaisee kansioseurannan.</p>');
  $('#choose').onclick=()=>$('#file').click();
  $('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const next=await readFile(f);disconnect();load(next);dialog.close();notify('Tiedot päivitetty · '+fi(now.date))}catch(x){err(x.message)}finally{e.target.value=''}};
  if($('#resetDemo'))$('#resetDemo').onclick=()=>{disconnect();load(window.DEMO);dialog.close()};
  if(folderOk)$('#linkFolder').onclick=async()=>{
    if(watchFolder){disconnect();render();dialog.close();notify('Kansioseuranta katkaistu.');return}
    try{
      const handle=await window.showDirectoryPicker({mode:'read'});
      const found=await latest(handle);const next=await readFile(found.file);
      if(!data.demo&&next.series.at(-1).date<series.at(-1).date)throw Error('Kansiossa on vain aikaisempia päätöksiä.');
      watchFolder=handle;sourceStamp=found.stamp;load(next);watchTimer=setInterval(checkFolder,60000);
      dialog.close();notify('Kansio yhdistetty · '+fi(now.date));
    }catch(x){if(x.name!=='AbortError')err(x.name==='Error'?x.message:'Kansion luku ei onnistunut. Voit valita yksittäisen tiedoston.')}
  };
}
async function readFile(file){
  if(!file.name.toLowerCase().endsWith('.json')||file.size>32*1024*1024)throw Error('Valitse enintään 32 Mt:n JSON-tiedosto.');
  let parsed;try{parsed=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw Error('Tiedoston lukeminen ei onnistunut. Valitse alkuperäinen Salkku-JSON.')}
  const next=window.parsePortfolio(parsed),key=/^Salkku-(\d{4}-\d{2}-\d{2})\.json$/i.exec(file.name);
  if(key&&next.series.at(-1).date!==key[1])throw Error('Tiedoston päivämäärä ja viimeinen havainto eivät täsmää.');
  return next;
}
async function latest(handle){
  let newest=null;
  for await(const entry of handle.values())if(entry.kind==='file'&&/^Salkku-\d{4}-\d{2}-\d{2}\.json$/i.test(entry.name)&&(!newest||entry.name>newest.name))newest=entry;
  if(!newest)throw Error('Kansiossa ei ole päivättyjä Salkku-JSON-tiedostoja.');
  const file=await newest.getFile();return {file,stamp:[file.name,file.size,file.lastModified].join('|')};
}
function disconnect(){clearInterval(watchTimer);watchFolder=null;sourceStamp='';watchError=''}
async function checkFolder(){
  if(!watchFolder||busy||dialog.open||document.hidden)return;
  const handle=watchFolder;busy=true;
  try{
    const found=await latest(handle);if(handle!==watchFolder||found.stamp===sourceStamp)return;
    const next=await readFile(found.file);if(handle!==watchFolder||next.series.at(-1).date<series.at(-1).date)return;
    sourceStamp=found.stamp;watchError='';load(next);notify('Uusi päätös · '+fi(now.date));
  }catch(x){if(watchError!==x.message){watchError=x.message;notify('Kansion päivitys ei onnistunut. Viimeiset tarkistetut tiedot näkyvät edelleen.')}}finally{busy=false}
}
document.addEventListener('visibilitychange',checkFolder);
$('#dataButton').onclick=$('#loadTop').onclick=dataPanel;
load(data);
let frame;
const resize=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{draw();heatmap()})});
resize.observe(plot);resize.observe($('#map'));document.fonts.ready.then(()=>{draw();heatmap();navigate()});
})();
