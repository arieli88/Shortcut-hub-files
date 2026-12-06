/* Shared by design-v1.html and admin.html: the date strip (day | date | Hebrew date | parasha, from Hebcal)
   and the day/night look: B (paper, light) between sunrise and sunset in Tel Aviv, A (neon, dark) at night.
   Needs #cDay #cG #cH #cP in the bar, and #skinBtn #skinName #themeBtn. onLook runs after the look changes. */
function hubBar(onLook){
  const $=id=>document.getElementById(id),TLV=293397,today=new Date(),ymd=today.toLocaleDateString('en-CA');
  const H=document.documentElement,noMarks=s=>s.replace(/[֑-ׇ]/g,'');
  let heb='',manual=false,sun=null;
  $('cDay').textContent=new Intl.DateTimeFormat('he-IL',{weekday:'long'}).format(today);
  $('cG').textContent=today.toLocaleDateString('he-IL');
  // one fetch per endpoint per day, kept in localStorage
  async function hebcal(key,url){const k='hc:'+key+':'+ymd;try{const c=localStorage.getItem(k);if(c)return JSON.parse(c)}catch{}
    const j=await (await fetch(url)).json();try{localStorage.setItem(k,JSON.stringify(j))}catch{}return j}
  hebcal('conv',`https://www.hebcal.com/converter?cfg=json&g2h=1&strict=1&date=${ymd}`).then(j=>{const p=j.heDateParts;
    $('cH').textContent=`${p.d} ${p.m} ${p.y}`;heb=`${p.d} ${p.m} ${p.y}`.replace(/[״׳"']/g,'')})
    .catch(()=>{$('cH').textContent=new Intl.DateTimeFormat('he-IL-u-ca-hebrew',{day:'numeric',month:'long'}).format(today)})
    .finally(()=>$('cH').classList.remove('wait'));
  hebcal('shab',`https://www.hebcal.com/shabbat?cfg=json&geonameid=${TLV}&M=on&lg=he`).then(j=>{const p=j.items.find(x=>x.category==='parashat');
    $('cP').textContent=p?noMarks(p.title):'';$('cP').classList.remove('wait')}).catch(()=>{$('cP').remove()});
  function setLook(skin,theme){H.dataset.skin=skin;H.dataset.theme=theme;$('skinName').textContent=skin==='neon'?'A · Neon':'B · Paper';onLook?.()}
  function auto(){if(manual)return;const now=new Date(),day=sun?now>=sun[0]&&now<sun[1]:now.getHours()>=6&&now.getHours()<18;
    const want=day?'paper':'neon';if(H.dataset.skin!==want)setLook(want,day?'light':'dark')}
  hebcal('zman',`https://www.hebcal.com/zmanim?cfg=json&geonameid=${TLV}&date=${ymd}`).then(j=>{sun=[new Date(j.times.sunrise),new Date(j.times.sunset)];auto()}).catch(()=>{});
  setInterval(auto,60000);
  $('themeBtn').onclick=()=>{manual=true;H.dataset.theme=H.dataset.theme==='dark'?'light':'dark';onLook?.()};
  $('skinBtn').onclick=()=>{manual=true;setLook(H.dataset.skin==='neon'?'paper':'neon',H.dataset.theme)};
  return {auto,setLook,get heb(){return heb}};
}
