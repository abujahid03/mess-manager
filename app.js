const $ = id => document.getElementById(id);
const today = new Date().toISOString().slice(0,10);
let db = JSON.parse(localStorage.getItem('smartMessDB') || '{"members":[],"meals":[],"deposits":[],"market":[]}');
const money = n => '৳' + Number(n||0).toLocaleString('bn-BD',{maximumFractionDigits:2});
const num = n => Number(n||0).toLocaleString('bn-BD',{maximumFractionDigits:2});
function save(){localStorage.setItem('smartMessDB',JSON.stringify(db));render();}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1800);}
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function memberName(id){return db.members.find(m=>m.id===id)?.name || 'মুছে ফেলা সদস্য';}
function render(){
 const meals=db.meals.reduce((a,x)=>a+Number(x.count),0), market=db.market.reduce((a,x)=>a+Number(x.amount),0), deposits=db.deposits.reduce((a,x)=>a+Number(x.amount),0), rate=meals?market/meals:0;
 $('totalMarket').textContent=money(market);$('totalMeals').textContent=num(meals);$('mealRate').textContent=money(rate);$('totalDeposit').textContent=money(deposits);
 const opts=db.members.map(m=>`<option value="${m.id}">${safe(m.name)}</option>`).join('');
 $('mealMember').innerHTML=opts||'<option value="">আগে মেম্বার যুক্ত করুন</option>';$('depositMember').innerHTML=opts||'<option value="">আগে মেম্বার যুক্ত করুন</option>';
 $('memberList').innerHTML=db.members.length?db.members.map(m=>`<div class="member-row"><span><b>${safe(m.name)}</b><small>মিল: ${num(db.meals.filter(x=>x.memberId===m.id).reduce((a,x)=>a+Number(x.count),0))} · জমা: ${money(db.deposits.filter(x=>x.memberId===m.id).reduce((a,x)=>a+Number(x.amount),0))}</small></span><button class="delete" data-del-member="${m.id}">ডিলেট</button></div>`).join(''):'<p class="empty">এখনো কোনো মেম্বার নেই।</p>';
 $('mealList').innerHTML=records(db.meals.slice().reverse(),x=>`${safe(memberName(x.memberId))} · ${safe(x.date)}`,x=>`${num(x.count)} মিল`,'meal');
 $('depositList').innerHTML=records(db.deposits.slice().reverse(),x=>`${safe(memberName(x.memberId))} · ${safe(x.date)}${x.note?' · '+safe(x.note):''}`,x=>money(x.amount),'deposit');
 $('marketList').innerHTML=records(db.market.slice().reverse(),x=>`${safe(x.title)} · ${safe(x.date)}`,x=>money(x.amount),'market');
}
function records(arr,label,amount,type){return arr.length?arr.map(x=>`<div class="record"><span>${label(x)}</span><span class="amount">${amount(x)} <button class="delete" data-del-${type}="${x.id}">×</button></span></div>`).join(''):'<p class="empty">কোনো তথ্য যোগ করা হয়নি।</p>'}
$('memberForm').addEventListener('submit',e=>{e.preventDefault();const name=$('memberName').value.trim();if(!name)return;db.members.push({id:crypto.randomUUID(),name});$('memberName').value='';save();toast('মেম্বার যুক্ত হয়েছে');});
$('mealForm').addEventListener('submit',e=>{e.preventDefault();if(!db.members.length)return toast('আগে মেম্বার যুক্ত করুন');db.meals.push({id:crypto.randomUUID(),memberId:$('mealMember').value,date:$('mealDate').value,count:Number($('mealCount').value)});save();toast('মিল সংরক্ষণ হয়েছে');});
$('depositForm').addEventListener('submit',e=>{e.preventDefault();if(!db.members.length)return toast('আগে মেম্বার যুক্ত করুন');db.deposits.push({id:crypto.randomUUID(),memberId:$('depositMember').value,date:$('depositDate').value,amount:Number($('depositAmount').value),note:$('depositNote').value.trim()});$('depositAmount').value='';$('depositNote').value='';save();toast('টাকা জমা সংরক্ষণ হয়েছে');});
$('marketForm').addEventListener('submit',e=>{e.preventDefault();db.market.push({id:crypto.randomUUID(),date:$('marketDate').value,title:$('marketTitle').value.trim(),amount:Number($('marketAmount').value)});$('marketTitle').value='';$('marketAmount').value='';save();toast('বাজার খরচ যোগ হয়েছে');});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.delMember){const id=b.dataset.delMember;if(confirm('এই সদস্য ও তার সব মিল/জমার তথ্য মুছে ফেলবেন?')){db.members=db.members.filter(x=>x.id!==id);db.meals=db.meals.filter(x=>x.memberId!==id);db.deposits=db.deposits.filter(x=>x.memberId!==id);save();}}
 for(const type of ['meal','deposit','market']){const id=b.dataset['del'+type[0].toUpperCase()+type.slice(1)];if(id){db[type==='market'?'market':type+'s']=db[type==='market'?'market':type+'s'].filter(x=>x.id!==id);save();}}
});
function monthReport(){
 const month=$('reportMonth').value; if(!month)return toast('রিপোর্টের মাস নির্বাচন করুন');
 const inMonth=x=>x.date.startsWith(month), meals=db.meals.filter(inMonth), deps=db.deposits.filter(inMonth), markets=db.market.filter(inMonth);
 const totalMeals=meals.reduce((a,x)=>a+Number(x.count),0), totalMarket=markets.reduce((a,x)=>a+Number(x.amount),0), rate=totalMeals?totalMarket/totalMeals:0;
 const rows=db.members.map(m=>{const mc=meals.filter(x=>x.memberId===m.id).reduce((a,x)=>a+Number(x.count),0), dp=deps.filter(x=>x.memberId===m.id).reduce((a,x)=>a+Number(x.amount),0);return `<tr><td>${safe(m.name)}</td><td>${num(mc)}</td><td>${money(dp)}</td><td>${money(mc*rate)}</td><td>${money(dp-mc*rate)}</td></tr>`}).join('');
 const w=window.open('','_blank');if(!w)return toast('পপ-আপ অনুমতি দিন');
 w.document.write(`<html lang="bn"><head><meta charset="utf-8"><title>${month} Mess Report</title><style>body{font-family:Arial,sans-serif;padding:25px;color:#17251f}h1,p{text-align:center}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border:1px solid #aaa;padding:8px;text-align:left}th{background:#eee}.sum{display:flex;gap:30px;margin:20px 0;flex-wrap:wrap}.brand{text-align:center;color:#555;font-size:12px}@media print{button{display:none}}</style></head><body><h1>Smart Mess Manager</h1><p>মাসিক রিপোর্ট: ${month}</p><p class="brand">Created by Abujahid</p><div class="sum"><b>মোট বাজার: ${money(totalMarket)}</b><b>মোট মিল: ${num(totalMeals)}</b><b>মিল রেট: ${money(rate)}</b><b>মোট জমা: ${money(deps.reduce((a,x)=>a+Number(x.amount),0))}</b></div><h3>সদস্যভিত্তিক হিসাব</h3><table><tr><th>সদস্য</th><th>মিল</th><th>জমা</th><th>মিল খরচ</th><th>বাকি / উদ্বৃত্ত</th></tr>${rows}</table><h3>বাজারের তালিকা</h3><table><tr><th>তারিখ</th><th>বিবরণ</th><th>টাকা</th></tr>${markets.map(x=>`<tr><td>${safe(x.date)}</td><td>${safe(x.title)}</td><td>${money(x.amount)}</td></tr>`).join('')}</table><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();
}
$('pdfBtn').addEventListener('click',monthReport);
$('clearBtn').addEventListener('click',()=>{if(confirm('সব সদস্য ও হিসাব স্থায়ীভাবে মুছে ফেলবেন?')){db={members:[],meals:[],deposits:[],market:[]};save();}});
['mealDate','depositDate','marketDate'].forEach(id=>$(id).value=today);
$('reportMonth').value=today.slice(0,7);
render();
