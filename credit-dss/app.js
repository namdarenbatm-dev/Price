(()=>{'use strict';
const defaults={base:20000000,qty:60000,agents:300,rate:24,fee:6,months:6,settle:1,down:0,repay:'bullet',method:'discount'};
const fieldGroups={
sales:[['base','قیمت پایه دستگاه','تومان',1],['qty','تعداد دستگاه سالانه','دستگاه',1],['agents','تعداد نمایندگان','نماینده',1]],
credit:[['months','سررسید اعتبار نماینده','ماه',1],['settle','زمان تسویه تولیدکننده','ماه',0],['down','درصد پیش‌پرداخت','درصد',0]],
rates:[['rate','نرخ سالانه تنزیل','درصد',0],['fee','کارمزد مستقل سالانه','درصد',0],['repay','نوع بازپرداخت','',0],['method','روش قیمت‌گذاری','',0]]
};
const fa=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});const fa0=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:0});
const $=id=>document.getElementById(id);
const fmt=n=>Number.isFinite(n)?fa0.format(Math.round(n)):'—';
const small=n=>Number.isFinite(n)?fa.format(n):'—';
const billion=n=>small(n/1e9);
const pct=n=>small(n)+'٪';
const qs=(selector)=>Array.from(document.querySelectorAll(selector));
const key='techno-credit-inputs-v3',savedKey='techno-credit-scenarios-v3';
function getStore(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function putStore(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let state={...defaults,...(getStore(key)||{})};
function fieldMarkup([id,label,unit,min]){
const value=state[id];
if(id==='repay')return '<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'" data-field="'+id+'"><option value="bullet"'+(value==='bullet'?' selected':'')+'>تسویه یکجا در سررسید</option><option value="installments"'+(value==='installments'?' selected':'')+'>اقساط مساوی ماهانه</option></select></div>';
if(id==='method')return '<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'" data-field="'+id+'"><option value="discount"'+(value==='discount'?' selected':'')+'>تنزیل از مبلغ فاکتور</option><option value="simple"'+(value==='simple'?' selected':'')+'>افزودن ساده به اصل قیمت</option></select></div>';
const limits={base:[1000000,100000000,100000],qty:[1000,300000,1000],agents:[10,2000,10],months:[1,24,1],settle:[0,Number(state.months),1],down:[0,100,1],rate:[0,100,0.5],fee:[0,100,0.5]};const [lo,hi,step]=limits[id];return '<div class="field slider-field"><label for="'+id+'">'+label+'<output id="out-'+id+'">'+small(value)+' '+unit+'</output></label><input id="'+id+'" data-field="'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+value+'" aria-label="'+label+'"><div class="range-ends"><span>'+small(lo)+'</span><span>'+small(hi)+'</span></div></div>';
}
function drawFields(){Object.keys(fieldGroups).forEach(k=>{$('fields-'+k).innerHTML=fieldGroups[k].map(fieldMarkup).join('')})}
function normalize(x){return { ...x, base:Number(x.base),qty:Number(x.qty),agents:Number(x.agents),rate:Number(x.rate),fee:Number(x.fee),months:Number(x.months),settle:Number(x.settle),down:Number(x.down)}}
function validate(x){
const a=['base','qty','agents','rate','fee','months','settle','down'];
if(a.some(k=>!Number.isFinite(x[k])))return 'لطفاً همه مقادیر عددی را تکمیل کن.';
if(x.base<=0||x.qty<=0||x.agents<=0)return 'قیمت پایه، تعداد دستگاه و تعداد نمایندگان باید بیشتر از صفر باشند.';
if(!Number.isInteger(x.qty)||!Number.isInteger(x.agents)||!Number.isInteger(x.months)||!Number.isInteger(x.settle))return 'تعداد دستگاه، نماینده و ماه‌ها باید عدد صحیح باشند.';
if(x.rate<0||x.fee<0||x.rate>100||x.fee>100)return 'نرخ‌های تنزیل و کارمزد باید بین صفر و صد باشند.';
if(x.months<1||x.months>24||x.settle<0||x.settle>x.months)return 'مدت بازپرداخت باید ۱ تا ۲۴ ماه و زمان تسویه بین صفر تا سررسید باشد.';
if(x.down<0||x.down>100)return 'پیش‌پرداخت باید بین صفر تا صد درصد باشد.';
if(!['bullet','installments'].includes(x.repay)||!['discount','simple'].includes(x.method))return 'روش بازپرداخت یا قیمت‌گذاری معتبر نیست.';
return '';
}
function calc(inputs){
const x=normalize(inputs),err=validate(x);if(err)return {err};
let discountTenor=0,feeTenor=0,creditMonths=0;
if(x.repay==='bullet'){discountTenor=Math.max(0,x.months-x.settle);feeTenor=x.months;creditMonths=x.months}
else{for(let m=1;m<=x.months;m++)discountTenor+=Math.max(0,m-x.settle)/x.months;feeTenor=(x.months+1)/2;creditMonths=(x.months+1)/2}
const creditShare=1-x.down/100;
const totalFraction=(x.rate*discountTenor+x.fee*feeTenor)/1200;
const denominator=1-creditShare*totalFraction;
if(x.method==='discount'&&denominator<=0)return {err:'جمع هزینه‌های مالی از بخش قابل تنزیل بیشتر است؛ نرخ‌ها یا دوره اعتبار را کاهش بده.'};
const price=x.method==='discount'?x.base/denominator:x.base*(1+creditShare*totalFraction);
if(!Number.isFinite(price)||price<=0)return {err:'قیمت محاسبه‌شده معتبر نیست.'};
const financeCost=price*creditShare*totalFraction;
const net=price-financeCost;
const cost=price-x.base;
const monthlyUnits=x.qty/12;
const grossCredit=price*creditShare;
const revolving=monthlyUnits*grossCredit*creditMonths;
const annual=price*x.qty;
const advance=monthlyUnits*(grossCredit-financeCost)*discountTenor;
return {x,price,cost,financeCost,net,creditShare,discountTenor,feeTenor,totalFraction,revolving,annual,monthlyUnits,advance,repLimit:revolving/x.agents,quota:x.qty/x.agents,err:''};
}
function write(id,text){const e=$(id);if(e)e.textContent=text}
function ratesFor(x){return [...new Set([6,18,23,24,30,36,42,x.rate])].sort((a,b)=>a-b)}
function buildChart(x){const rows=ratesFor(x).map(rate=>({rate, result:calc({...x,rate})})).filter(d=>!d.result.err);
if(!rows.length)return '<p>مقدار قابل ترسیم وجود ندارد.</p>';
const W=580,H=216,padL=38,padR=18,padT=12,padB=36;
const vals=rows.map(d=>d.result.price/1e6),max=Math.max(...vals),min=Math.min(...vals),spread=Math.max(1,max-min);
const xx=i=>padL+(W-padL-padR)*(i/(rows.length-1||1)),yy=v=>padT+(max-v+.08*spread)/(spread*1.16)*(H-padT-padB);
const pts=rows.map((d,i)=>xx(i)+','+yy(vals[i])).join(' ');
let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار تغییر قیمت اعتباری دستگاه با نرخ تنزیل">';
[0,1,2,3].forEach(i=>{let val=min+spread*i/3,y=yy(val);s+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+y+'" y2="'+y+'" stroke="#e9eef4" stroke-dasharray="4 5"/><text x="3" y="'+(y+4)+'" fill="#91a2b3" font-size="10">'+small(val)+'</text>'});
s+='<polyline points="'+pts+'" fill="none" stroke="#068eae" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
rows.forEach((d,i)=>{const cur=d.rate===x.rate;const cx=xx(i),cy=yy(vals[i]);s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(cur?6:4)+'" fill="'+(cur?'#064f8c':'#fff')+'" stroke="#068eae" stroke-width="3"/><text x="'+cx+'" y="'+(H-9)+'" font-size="11" fill="#7b90a4" text-anchor="middle">'+small(d.rate)+'٪</text>'});
s+='</svg><div style="font-size:11px;color:#91a0b0;margin-top:-3px">محور عمودی: میلیون تومان | محور افقی: نرخ سالانه تنزیل</div>';return s;
}
function render(){
if(state.settle>state.months)state.settle=state.months;const se=$('settle');if(se){se.max=state.months;se.value=state.settle;}Object.values(fieldGroups).flat().forEach(([id,label,unit])=>{if($('out-'+id))write('out-'+id,small(state[id])+' '+unit)});
const z=calc(state);const errorBox=$('validation');
if(errorBox){errorBox.textContent=z.err||'';errorBox.classList.toggle('visible',!!z.err)}
if(z.err){['heroPrice','heroNote','kpiIncrease','kpiAnnual','kpiLine','kpiCost','resultPrice','resultPercent','resultFee','resultNet','resultRep'].forEach(id=>write(id,'—'));write('heroNote',z.err);return}
write('heroPrice',fmt(z.price)+' تومان');write('heroNote','خالص فروشنده: '+fmt(z.net)+' تومان | دوره مؤثر تنزیل: '+small(z.discountTenor)+' ماه');
write('kpiIncrease',pct(100*z.cost/z.x.base));write('kpiAnnual',billion(z.annual));write('kpiLine',billion(z.revolving));write('kpiCost',billion(z.cost*z.x.qty));
write('detailAgents',fmt(z.x.agents)+' نماینده');write('detailUnits',fmt(z.x.qty)+' دستگاه');write('detailQuota',small(z.quota)+' دستگاه');write('detailMonthly',small(z.monthlyUnits)+' دستگاه');write('detailNet',fmt(z.net)+' تومان');write('detailTenor',small(z.discountTenor)+' ماه');
write('resultPrice',fmt(z.price)+' تومان');write('resultPercent',pct(100*z.cost/z.x.base));write('resultFee',fmt(z.financeCost)+' تومان');write('resultNet',fmt(z.net)+' تومان');write('resultRep',fmt(z.repLimit)+' تومان');
$('rateChart').innerHTML=buildChart(z.x);
$('comparisonRows').innerHTML=ratesFor(z.x).map(rate=>{const y=calc({...z.x,rate}),ok=!y.err,selected=rate===z.x.rate;return '<tr'+(selected?' class="selected"':'')+'><td>'+pct(rate)+(selected?' ◀':'')+'</td><td>'+(ok?fmt(y.price):'نامعتبر')+'</td><td>'+(ok?pct(y.cost/y.x.base*100):'—')+'</td><td>'+(ok?billion(y.cost*y.x.qty):'—')+'</td><td>'+(ok?billion(y.revolving):'—')+'</td></tr>'}).join('');
putStore(key,z.x);if($('matrixRows'))renderMatrix();
}
function goto(name){qs('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));qs('.view').forEach(p=>p.classList.toggle('active',p.id==='view-'+name));window.scrollTo({top:0,behavior:'instant'});if(name==='saved')showSaved();if(name==='matrix')renderMatrix()}
function listSaved(){const data=getStore(savedKey);return Array.isArray(data)?data:[]}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showSaved(){const arr=listSaved();$('savedList').innerHTML=arr.length?arr.map((r,i)=>'<div class="scenario"><div><b>'+escapeHtml(r.name||'بدون عنوان')+'</b><small>'+escapeHtml(r.date||'')+' • '+fmt(r.input.base)+' تومان پایه • '+small(r.input.rate)+'٪ تنزیل</small></div><div class="actions"><button class="btn blue" data-load="'+i+'">بارگذاری</button><button class="btn light" data-delete="'+i+'">حذف</button></div></div>').join(''):'<div class="empty">هنوز سناریویی ذخیره نشده است. از بخش محاسبات یک سناریو ایجاد کن.</div>'}
function save(){const z=calc(state);if(z.err){goto('calculator');return}const name=prompt('نام سناریو را وارد کن:','سناریوی فروش اعتباری '+new Date().toLocaleDateString('fa-IR'));if(name===null)return;const arr=listSaved();arr.unshift({name:(name.trim()||'بدون عنوان').slice(0,100),date:new Date().toLocaleString('fa-IR'),input:{...state}});if(!putStore(savedKey,arr.slice(0,100)))alert('ذخیره در مرورگر در دسترس نیست.');else{showSaved();goto('saved')}}
function refreshInputs(){drawFields();render()}
function csv(){const z=calc(state);if(z.err)return;const headers=['نرخ سالانه تنزیل','قیمت اعتباری تومان','افزایش درصد','هزینه مالی سالانه تومان','خط اعتبار تومان'];const rows=ratesFor(z.x).map(rate=>{let y=calc({...z.x,rate});return y.err?[rate,'','','','']:[rate,y.price,y.cost/y.x.base*100,y.cost*y.x.qty,y.revolving]});const content='\uFEFF'+[headers,...rows].map(r=>r.join(',')).join('\r\n');const a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='techno-credit-scenarios.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500)}
function migrate(){if(listSaved().length)return;const old=getStore('credit-scenarios');if(!Array.isArray(old)||!old.length)return;const mapped=old.filter(v=>v&&v.x).map(v=>({name:'سناریوی قبلی',date:v.date||'',input:{...defaults,...v.x}}));if(mapped.length)putStore(savedKey,mapped)}
document.addEventListener('input',e=>{const id=e.target.dataset.field;if(!id)return;state[id]=['repay','method'].includes(id)?e.target.value:(e.target.value===''?NaN:Number(e.target.value));render()});
document.addEventListener('change',e=>{const id=e.target.dataset.field;if(!id)return;state[id]=['repay','method'].includes(id)?e.target.value:Number(e.target.value);render()});
document.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.dataset.view)goto(btn.dataset.view);if(btn.dataset.goto)goto(btn.dataset.goto);if(btn.dataset.action==='save')save();if(btn.dataset.action==='reset'){state={...defaults};refreshInputs()}if(btn.dataset.action==='export')csv();if(btn.dataset.load!==undefined){const a=listSaved()[Number(btn.dataset.load)];if(a){state={...defaults,...a.input};refreshInputs();goto('calculator')}}if(btn.dataset.delete!==undefined){const a=listSaved();a.splice(Number(btn.dataset.delete),1);putStore(savedKey,a);showSaved()}});

const axes={months:{label:'مدت بازپرداخت (ماه)',values:[2,3,4,6,9,12]},settle:{label:'زمان تسویه تولیدکننده (ماه)',values:[0,1,2,3,4,6]},rate:{label:'نرخ تنزیل سالانه (درصد)',values:[6,12,18,24,30,36,42]},down:{label:'پیش‌پرداخت نقدی (درصد)',values:[0,10,20,30,40,50]},fee:{label:'کارمزد سالانه (درصد)',values:[0,3,6,9,12]},base:{label:'قیمت پایه (تومان)',values:[10000000,15000000,20000000,25000000,30000000]},qty:{label:'فروش سالانه',values:[10000,30000,60000,100000,150000]},agents:{label:'تعداد نمایندگان',values:[100,200,300,500,1000]}};
function matrixData(){const a=$('axisA').value,b=$('axisB').value;const read=(id,k)=>{const v=$(id).value.trim();return v?v.replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).split(/[,، ]+/).map(Number).filter(Number.isFinite).slice(0,20):axes[k].values};return {a,b,av:read('valuesA',a),bv:read('valuesB',b)}}
function renderMatrix(){const {a,b,av,bv}=matrixData();const metric=$('matrixMetric').value;if(a===b){$('matrixRows').innerHTML='<tr><td>دو شاخص متفاوت انتخاب کنید.</td></tr>';return}const val=z=>metric==='price'?fmt(z.price):metric==='increase'?pct(z.cost/z.x.base*100):metric==='annual'?billion(z.annual):metric==='cost'?billion(z.cost*z.x.qty):metric==='rep'?fmt(z.repLimit):billion(z.revolving);$('matrixHead').innerHTML='<tr><th>'+axes[a].label+' / '+axes[b].label+'</th>'+bv.map(v=>'<th>'+fmt(v)+'</th>').join('')+'</tr>';$('matrixRows').innerHTML=av.map(v=>'<tr><th>'+fmt(v)+'</th>'+bv.map(w=>{const z=calc({...state,[a]:v,[b]:w});return '<td>'+ (z.err?'نامعتبر':'<button class="matrix-cell" data-ma="'+a+'" data-mb="'+b+'" data-va="'+v+'" data-vb="'+w+'">'+val(z)+'</button>')+'</td>'}).join('')+'</tr>').join('');write('matrixCount',fmt(av.length*bv.length)+' ترکیب قابل بررسی؛ خانه‌های نامعتبر قابل انتخاب نیستند.')}
function initMatrix(){for(const id of ['axisA','axisB'])$(id).innerHTML=Object.entries(axes).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join('');$('axisA').value='months';$('axisB').value='settle';for(const id of ['axisA','axisB','matrixMetric','valuesA','valuesB'])$(id).addEventListener('change',()=>{if(id==='axisA')$('valuesA').value='';if(id==='axisB')$('valuesB').value='';renderMatrix()});document.addEventListener('click',e=>{const t=e.target.closest('[data-ma]');if(!t)return;state={...state,[t.dataset.ma]:Number(t.dataset.va),[t.dataset.mb]:Number(t.dataset.vb)};refreshInputs();goto('calculator')});renderMatrix()}
migrate();drawFields();initMatrix();render();if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();