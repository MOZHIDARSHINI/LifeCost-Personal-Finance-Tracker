const $=id=>document.getElementById(id);
const incomeCats=['Salary','Pocket Money','Freelance','Business','Other Income'];
const expenseCats=['Food','Travel','Shopping','Education','Bills','Entertainment','Health','Other'];
let transactions=JSON.parse(localStorage.getItem('lifecost_transactions')||'[]');
let monthlyBudget=Number(localStorage.getItem('lifecost_budget')||0);
const today=new Date().toISOString().slice(0,10);
$('tx-date').value=today;
$('month-label').textContent=new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const currentMonth=today.slice(0,7);
function monthTx(){return transactions.filter(t=>t.date.slice(0,7)===currentMonth)}
function totals(){let ts=monthTx(),inc=ts.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),exp=ts.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);return {inc,exp,sav:inc-exp,bal:inc-exp}}
function save(){localStorage.setItem('lifecost_transactions',JSON.stringify(transactions));localStorage.setItem('lifecost_budget',monthlyBudget);render()}
function iconFor(cat){return ({Salary:'↗','Pocket Money':'＋',Freelance:'⌘',Food:'☕',Travel:'↗',Shopping:'◇',Education:'▤',Bills:'▣',Entertainment:'♫',Health:'＋',Savings:'◎'})[cat]||'◈'}
function transactionHTML(t){return `<div class="transaction"><div class="tx-icon">${iconFor(t.category)}</div><div class="tx-info"><b>${escapeHTML(t.title)}</b><small>${escapeHTML(t.category)} · ${t.date}</small></div><div class="tx-amount ${t.type}">${t.type==='income'?'+':'−'}${money(t.amount)}</div></div>`}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function listHTML(items){return items.length?items.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(transactionHTML).join(''):'<div class="empty">No transactions yet. Add one to get started.</div>'}
function render(){let t=totals();$('total-income').textContent=money(t.inc);$('total-expenses').textContent=money(t.exp);$('total-savings').textContent=money(t.sav);$('balance').textContent=money(t.bal);$('recent-list').innerHTML=listHTML(monthTx().slice(-5).reverse());$('income-list').innerHTML=listHTML(transactions.filter(x=>x.type==='income'));$('expense-list').innerHTML=listHTML(transactions.filter(x=>x.type==='expense'));let pct=monthlyBudget?Math.min(100,t.exp/monthlyBudget*100):0;$('budget-summary').innerHTML=monthlyBudget?`<div class="budget-numbers"><span>Used <b>${money(t.exp)}</b></span><span>Limit <b>${money(monthlyBudget)}</b></span></div><div class="budget-progress"><span style="width:${pct}%"></span></div><div class="budget-numbers"><span>${pct.toFixed(0)}% used</span><span>${money(Math.max(0,monthlyBudget-t.exp))} left</span></div>`:'<div class="empty">Set a monthly budget to see your progress.</div>';$('budget-spent').textContent=money(t.exp);$('budget-input').value=monthlyBudget||'';$('savings-big').textContent=money(t.sav);$('savings-note').textContent=t.sav>=0?'Nice! You are saving money this month.':'Your expenses are higher than your income this month.';$('savings-breakdown').innerHTML=`<div class="breakdown-row"><span>Income received</span><b>${money(t.inc)}</b></div><div class="breakdown-row"><span>Expenses paid</span><b>${money(t.exp)}</b></div><div class="breakdown-row"><span>Net savings</span><b>${money(t.sav)}</b></div>`;$('budget-detail').innerHTML=monthlyBudget?`<div class="budget-detail"><div class="budget-numbers"><span>Monthly limit</span><b>${money(monthlyBudget)}</b></div><div class="budget-progress"><span style="width:${pct}%"></span></div><div class="budget-numbers"><span>Spent: ${money(t.exp)}</span><span>Remaining: ${money(monthlyBudget-t.exp)}</span></div>${t.exp>monthlyBudget?'<p style="color:#e76c7d;font-size:12px;margin-top:15px">⚠ You have exceeded your monthly budget.</p>':''}</div>`:'<p class="empty">Enter a budget amount above to start planning.</p>'}
function showModal(type='expense'){$('transaction-type').value=type;$('modal-title').textContent=type==='income'?'Add income':'Add expense';$('tx-category').innerHTML=(type==='income'?incomeCats:expenseCats).map(c=>`<option>${c}</option>`).join('');$('tx-title').value='';$('tx-amount').value='';$('tx-date').value=today;$('tx-note').value='';$('modal').classList.remove('hidden')}
function hideModal(){$('modal').classList.add('hidden')}
function navigate(page){document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));$(page+'-page').classList.remove('hidden');document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.page===page));$('page-title').textContent=page==='dashboard'?'Dashboard':page==='income'?'Income Management':page==='expenses'?'Expense Tracker':page==='budget'?'Budget Planner':'Savings Overview';location.hash=page}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();navigate(el.dataset.page)}));
$('quick-add').onclick=()=>showModal('expense');document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>showModal(b.dataset.add));$('close-modal').onclick=hideModal;$('modal').addEventListener('click',e=>{if(e.target===$('modal'))hideModal()});
$('transaction-form').onsubmit=e=>{e.preventDefault();transactions.push({id:Date.now(),type:$('transaction-type').value,title:$('tx-title').value.trim(),amount:Number($('tx-amount').value),date:$('tx-date').value,category:$('tx-category').value,note:$('tx-note').value.trim()});save();hideModal();toast('Transaction saved successfully')};
$('budget-form').onsubmit=e=>{e.preventDefault();monthlyBudget=Number($('budget-input').value);save();toast('Monthly budget updated')};
let toastTimer;function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)||'dashboard'));render();navigate(location.hash.slice(1)||'dashboard');

// Future balance predictor: averages recorded monthly income/expenses and projects forward.
function runForecast(){
  const ts=transactions, months=Number($('forecast-months').value||3);
  const monthKeys=[...new Set(ts.map(t=>t.date.slice(0,7)))].sort();
  let avgIncome=0,avgExpense=0;
  if(monthKeys.length){
    const totalsByMonth=monthKeys.map(key=>{let list=ts.filter(t=>t.date.slice(0,7)===key);return {inc:list.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),exp:list.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0)}});
    avgIncome=totalsByMonth.reduce((s,x)=>s+x.inc,0)/totalsByMonth.length;
    avgExpense=totalsByMonth.reduce((s,x)=>s+x.exp,0)/totalsByMonth.length;
  }
  const net=avgIncome-avgExpense;
  const current=Number($('forecast-start').value||totals().bal);
  let balance=current,rows='';
  for(let i=1;i<=months;i++){
    balance+=net;
    let date=new Date();date.setMonth(date.getMonth()+i);
    rows+=`<div class="breakdown-row"><span>${date.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</span><b>${money(balance)}</b></div>`;
  }
  $('forecast-income').textContent=money(avgIncome);$('forecast-expense').textContent=money(avgExpense);$('forecast-saving').textContent=money(net);$('forecast-final').textContent=money(balance);$('forecast-caption').textContent=`Projected balance after ${months} month${months>1?'s':''}, starting from ${money(current)}.`;$('forecast-table').innerHTML=`<h3 style="font:700 15px Manrope;margin:25px 0 10px">Month-by-month projection</h3>${rows}`;
}
$('run-forecast').onclick=runForecast;
$('forecast-months').onchange=runForecast;
