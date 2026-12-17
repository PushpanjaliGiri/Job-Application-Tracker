const $ = selector => document.querySelector(selector);
const main = $('main'), modal = $('dialog');
const paths = {
 home:'M3 10L12 3l9 7v11h-6v-7H9v7H3Z',
 dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 applications:'M2 7h20v14H2zM8 7V3h8v4M2 12q10 5 20 0M12 13v3',
 schedule:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15l3 3 5-5',
 notifications:'M3 18h18l-2-4v-4a7 7 0 0 0-14 0v4zM10 21h4M12 2v1',
 analytics:'M3 3v18h18M8 16v-5M14 16V5M20 16V8',
 settings:'M3 6h5m4 0h9M3 18h10m4 0h4M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 menu:'M3 6h18M3 12h18M3 18h18', arrow:'M4 12h16m-6-6 6 6-6 6',
 mail:'M2 5h20v14H2zM2 5l10 8L22 5'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const pages = {home:'Home',dashboard:'Dashboard',applications:'Applications',schedule:'Schedule',notifications:'Notifications',analytics:'Analytics',settings:'Settings'};
const statuses = ['Saved','Applied','Shortlisted','Assessment','Interview','Offered','Rejected','Withdrawn'];
const escapeHTML = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let notices = [], refreshId = 0;
let jobs = [], user = null, version = 0;

async function api(path, method='GET', data){
 const headers = {};
 if(method !== 'GET'){
   const csrf = await api('csrf');
   headers['X-CSRF-TOKEN'] = csrf.token;
 }
 const login = path==='login';
 if(data && !login) headers['Content-Type']='application/json';
 const response = await fetch('/api/'+path,{
   method, headers, cache:'no-store',
   body:login ? new URLSearchParams(data) : JSON.stringify(data)
 });
 if(response.status===401 && path==='me') return null;
 if(!response.ok){
   if(response.status===401 && !login) signedOut();
   const errors = {400:'Check the required fields, dates and text lengths.',401:login?'Incorrect email or password.':'Please sign in again.',403:'Session expired. Please retry.',404:'Application no longer available.',409:'This email is already registered.'};
   throw new Error(errors[response.status] || 'Unable to complete this request. Please retry.');
 }
 return response.headers.get('content-type')?.includes('application/json') ? response.json() : null;
}
function signedOut(){
 ++version;
 notices=[];
 $('header').replaceChildren();
 $('aside').replaceChildren();
 user=null;
 jobs=[];
 modal.close();
 main.replaceChildren();
 location.hash='login';
}
async function logout(){
 try {
   await api('logout','POST');
   signedOut();
 } catch(error){ toast(error.message); }
}
let charts = [], timer;
const dateLabel = date => date ? new Date(date.length===10 ? date+'T00:00' : date).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:date.length>10?'short':undefined}) : '—';
const options = selected => statuses.map(s=>`<option ${selected===s?'selected':''}>${s}</option>`).join('');
function toast(message){
 $('#toast').textContent = message;
 clearTimeout(timer);
 timer = setTimeout(()=>$('#toast').textContent='',4000);
}
async function render(){
 const current = ++version;
 main.replaceChildren();
 charts.forEach(chart=>chart.destroy());
 charts=[];
 modal.close();
 document.body.classList.remove('open');
 const route = location.hash.slice(1);
 const page = Object.hasOwn(pages,route) || ['login','register'].includes(route) ? route : 'home';
 try {
   const profile = await api('me');
   if(current!==version) return;
   user=profile;
   const incoming=user ? await api('notifications') : [];
   if(current!==version) return;
   notices=incoming;
   jobs=[];
   if(!user && !['home','login','register'].includes(page)){location.hash='login';return;}
   if(user && ['login','register'].includes(page)){location.hash='dashboard';return;}
   if(user && ['dashboard','applications','schedule','analytics'].includes(page)){
     const records=await api('applications');
     if(current!==version) return;
     jobs=records;
   }
 } catch(error){
   main.innerHTML='<section class="panel">Could not load your workspace. <button data-action="retry">Retry</button></section>';
   return;
 }
 const title = pages[page] || (page==='login'?'Log in':'Register');
 document.title = title+' | Job Application Tracker';
 $('aside').innerHTML = `<a class="brand" href="#home"><i>${icon('applications')}</i>Job Application<br>Tracker</a>
 <nav>${Object.entries(pages).map(([id,label])=>`<a href="#${id}" ${id===page?'aria-current="page"':''}>${icon(id)}${label}</a>`).join('')}</nav>
 <small>${user?escapeHTML(user.fullName || user.email):'Job Application Tracker'}</small>`;
 $('header').innerHTML = `<button class="mobile" aria-label="Open navigation" data-action="menu">${icon('menu')}</button><strong>${title}</strong><div class="actions">${user?`<a class="bell" href="#notifications">${icon('notifications')}<b></b></a><button data-action="logout">Log out</button>`:'<a href="#login">Log in</a><a class="btn" href="#register">Register</a>'}</div>`;
 main.innerHTML = '';
 updateBell();
 if(page==='home') home();
 else if(['login','register'].includes(page)) account(page);
 else {
 main.innerHTML = `<section class="heading"><h1>${title}</h1>${['dashboard','applications','schedule'].includes(page)?'<button data-action="add">＋ Add application</button>':''}</section>`;
 ({applications,dashboard,schedule,notifications,analytics,settings})[page]();
 }
 window.scrollTo(0,0);
}
function home(){
 const features = [['applications','Track applications','Keep roles, notes and progress together.'],['schedule','Plan interviews','See interviews and follow-ups in one place.'],['analytics','Explore insights','See how your applications are progressing.']];
 main.innerHTML = `<section class="hero"><div><span class="eyebrow">Job Application Tracker</span>
 <h1>Your job search,<br><em>organized.</em></h1>
 <p>Track applications, plan interviews and stay on top of every follow-up in one personal workspace.</p>
 <div class="actions"><a class="btn" href="#register">Get Started ${icon('arrow')}</a><a href="#dashboard">View dashboard</a></div></div>
 <img src="images/folder.svg" alt=""></section>
 <section class="cards">${features.map(([id,name,desc])=>`<a href="#${id}"><i>${icon(id)}</i><h2>${name}</h2>${desc}</a>`).join('')}</section>`;
}
function account(page){
 const login = page==='login';
 main.innerHTML = `<form class="panel account" autocomplete="off"><h1>${login?'Welcome back':'Create an account'}</h1>
 ${login?'':'<label>Full name<input name="fullName" required maxlength="80" autocomplete="name"></label>'}
 <label>Email<input name="email" required type="email" maxlength="255" autocomplete="username"></label>
 <label>Password<input name="password" required type="password" autocomplete="${login?'current-password':'new-password'}" minlength="8" maxlength="72" placeholder="At least 8 characters"></label>
 <small role="alert"></small><button>${login?'Log in':'Register'}</button>
 <a href="#${login?'register':'login'}">${login?'Create an account':'Already registered? Log in'}</a></form>`;
 $('form').onsubmit = async e=>{
   e.preventDefault();
   const form=e.target, data=Object.fromEntries(new FormData(form));
   const button=form.querySelector('button');
   button.disabled=true;
   try {
     if(!login){
       if(new TextEncoder().encode(data.password).length>72) throw new Error('Password must fit within 72 bytes.');
       await api('register','POST',data);
     }
     await api('login','POST',{email:data.email,password:data.password});
     location.hash='dashboard';
   } catch(error){form.querySelector('small').textContent=error.message;}
   finally {button.disabled=false;}
 };
}
const empty = (title,desc,id='applications',link='View applications')=>`<section class="panel empty"><h2>${title}</h2><p>${desc}</p><a class="btn" href="#${id}">${link}</a></section>`;
function row(job,detail){
 return `<article><div><b>${escapeHTML(job.company)}</b><small>${escapeHTML(job.role)} · ${escapeHTML(job.location)}</small></div>
 <span class="pill">${escapeHTML(job.status)}</span><div>${detail}</div>
 <div class="actions"><button class="light" data-edit="${job.id}">Edit</button><button class="text" data-delete="${job.id}">Delete</button></div></article>`;
}
function applications(){
 main.insertAdjacentHTML('beforeend',`<div class="filters"><input aria-label="Search applications" type="search" placeholder="Search company, role or location"><select aria-label="Filter by status"><option value="">All statuses</option>${options()}</select></div><section id="list"></section>`);
 $('.filters').oninput = list;
 list();
}
function list(){
 const query = $('.filters input').value.trim().toLowerCase(), status = $('.filters select').value;
 const matches = jobs.filter(j=>(!status || status===j.status) && [j.company,j.role,j.location].some(v=>(v||'').toLowerCase().includes(query)));
 $('#list').innerHTML = matches.map(j=>row(j,dateLabel(j.date)+'<small>'+escapeHTML(j.salary)+'</small>')).join('') ||
 `<div class="panel empty"><h2>${jobs.length?'No matches':'No applications yet'}</h2><p>${jobs.length?'Try another search or status.':'Add your first application to start tracking.'}</p></div>`;
}
function dashboard(){
 const submitted=jobs.filter(j=>j.status!=='Saved');
 const interviews=submitted.filter(j=>j.interviewed || j.interview || j.status==='Interview').length;
 const offers=submitted.filter(j=>j.receivedOffer || j.status==='Offered').length;
 const rate=n=>submitted.length ? Number((100*n/submitted.length).toFixed(1))+'%' : '?';
 const counts=[['Submitted',submitted.length,jobs.length+' tracked including saved'],['Interviews',interviews,rate(interviews)+' interview conversion'],['Offers',offers,rate(offers)+' offer conversion']];
 main.insertAdjacentHTML('beforeend',`<section class="cards">${counts.map(([label,n,note])=>`<a href="#applications">${label}<h1>${n}</h1><small>${note}</small></a>`).join('')}</section>
 <p>Rates use submitted applications. Scheduled interviews count toward interview conversion.</p>`);
 if(jobs.length) analytics();
 main.insertAdjacentHTML('beforeend','<h2>Recently added</h2>'+
 (jobs.slice(0,5).map(j=>row(j,dateLabel(j.date))).join('') || empty('Your workspace is ready','Add a job to see your statistics here.')));
}
let month=new Date();
function schedule(){
 const labels={interview:'Interview',follow:'Follow-up',deadline:'Deadline'};
 const events=jobs.flatMap(job=>Object.keys(labels).filter(k=>job[k]).map(k=>({job,date:job[k],label:labels[k]})));
 events.sort((a,b)=>a.date.localeCompare(b.date));
 main.insertAdjacentHTML('beforeend','<section class="panel" id="calendar"></section><h2>All scheduled events</h2>'+(events.map(e=>row(e.job,e.label+'<small>'+dateLabel(e.date)+'</small>')).join('') || empty('No scheduled events','Add an interview, deadline or follow-up date.')));
 const calendar=$('#calendar');
 function draw(){
   const year=month.getFullYear(), m=month.getMonth();
   const offset=new Date(year,m,1).getDay();
   const days=new Date(year,m+1,0).getDate();
   let cells=['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>'<b>'+d+'</b>').join('')+'<div></div>'.repeat(offset);
   for(let day=1;day<=days;day++){
     const date=new Date(year,m,day);
     const key=[year,String(m+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
     const matches=events.filter(e=>e.label==='Interview' && e.date.startsWith(key));
     cells+=`<div class="${date.toDateString()===new Date().toDateString()?'today':''}">${day}${matches.map(({job,date})=>`<button data-edit="${job.id}">${date.slice(11,16)} ${escapeHTML(job.company)}</button>`).join('')}</div>`;
   }
   calendar.innerHTML=`<h2>Interview calendar</h2><div class="month"><button data-step="-1" aria-label="Previous month">?</button><b>${month.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button data-step="1" aria-label="Next month">?</button></div><div class="days">${cells}</div>`;
 }
 calendar.onclick=e=>{
   if(e.target.dataset.step){
     month=new Date(month.getFullYear(),month.getMonth()+Number(e.target.dataset.step),1);
     draw();
   }
 };
 draw();
}
function updateBell(){
 const bell=$('.bell');
 if(!bell) return;
 const count=notices.filter(n=>!n.read).length;
 $('.bell b').textContent=count;
 bell.setAttribute('aria-label',count+' unread notifications');
}
function notifications(){
 main.insertAdjacentHTML('beforeend','<section id="inbox" aria-live="polite"></section>');
 showInbox();
}
function showInbox(){
 if(!$('#inbox')) return;
 $('#inbox').innerHTML=notices.map(n=>`<article class="notice ${n.read?'':'unread'}"><div><b>${escapeHTML(n.message)}</b><small>${dateLabel(n.createdAt)}</small></div>
 <div class="actions">${n.read?'Read':`<button class="light" data-read="${n.id}">Mark as read</button>`}<button class="text" data-dismiss="${n.id}">Delete</button></div></article>`).join('') || empty('No notifications','Reminders and status changes will appear here.');
}
async function refreshInbox(){
 const current=version, request=++refreshId;
 if(!user) return;
 try {
   const incoming=await api('notifications');
   if(current!==version || request!==refreshId) return;
   notices=incoming;
   updateBell();
   showInbox();
 } catch(error){toast(error.message);}
}
setInterval(()=>{if(!document.hidden) refreshInbox();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden && user) refreshInbox();});
function settings(){
 main.insertAdjacentHTML('beforeend',`<section class="panel">${icon('mail')}<h2>Gmail ? Coming Soon</h2><p>Email syncing is unavailable. Reminders appear in your tracker.</p></section>`);
}
function analytics(){
 if(!jobs.length) return main.insertAdjacentHTML('beforeend',empty('No data to chart','Charts will appear when you add applications.'));
 const dates = [...new Set(jobs.map(j=>j.date).filter(Boolean))].sort();
 main.insertAdjacentHTML('beforeend','<div class="graphs"><section class="panel"><h2>Current status</h2><div><canvas id="status"></canvas></div></section><section class="panel"><h2>Applications by date</h2><div>'+(dates.length?'<canvas id="dates"></canvas>':'No application dates recorded.')+'</div></section></div>');
 function chart(id,type,labels,data){
 charts.push(new Chart($(id),{type,data:{labels,datasets:[{data,backgroundColor:['#9277bf','#ebc4cb','#9ebfa9','#483d5b','#c5b4e3','#76a898','#ca8896','#aaa6ad']}]},options:{maintainAspectRatio:false,plugins:{legend:{display:type==='doughnut',position:'bottom'}},scales:type==='bar'?{y:{beginAtZero:true,ticks:{precision:0}}}:{}}}));
 }
 chart('#status','doughnut',statuses,statuses.map(s=>jobs.filter(j=>j.status===s).length));
 if(dates.length) chart('#dates','bar',dates,dates.map(d=>jobs.filter(j=>j.date===d).length));
}
const fields = [
 ['company','Company name'],['role','Job role'],['salary','Salary package'],['location','Location'],
 ['url','Job application URL','url'],['date','Application date','date'],
 ['interview','Interview date','datetime-local'],['follow','Follow-up date','date'],['deadline','Application deadline','date']
];
function editor(job={},remove=false){
 const inputs = fields.map(([name,label,type='text'])=>`<label>${label}<input type="${type}" name="${name}" value="${escapeHTML(job[name])}" ${['company','role'].includes(name)?'required pattern=".*\\S.*"':''} ${name==='url'?'pattern="https?://.+" placeholder="https://"':''}></label>`).join('');
 modal.innerHTML = `<form><h2>${remove?'Delete application?':job.id?'Edit application':'Add application'}</h2>
 ${remove?'<p>'+escapeHTML(job.company)+' · '+escapeHTML(job.role)+'</p>':`<div class="grid">${inputs}
 <label>Application status<select name="status">${options(job.status||'Saved')}</select></label>
 <label>Personal notes<textarea name="notes" maxlength="5000">${escapeHTML(job.notes)}</textarea></label></div>`}
 <div class="actions"><button type="button" class="light" data-action="cancel">Cancel</button><button>${remove?'Delete':'Save application'}</button></div></form>`;
 modal.showModal();
 $('dialog form').onsubmit = async e=>{
   e.preventDefault();
   const form=e.target;
   const entry=Object.fromEntries(new FormData(form));
   for(const name of ['date','follow','interview','deadline']) if(!entry[name]) entry[name]=null;
   const button=form.querySelector('button:last-child');
   button.disabled=true;
   try {
     const path='applications'+(job.id?'/'+job.id:'');
     const saved=await api(path,remove?'DELETE':job.id?'PUT':'POST',remove?undefined:entry);
     if(!form.isConnected) return;
     jobs=remove?jobs.filter(j=>j.id!==job.id):job.id?jobs.map(j=>j.id===job.id?saved:j):[saved,...jobs];
     modal.close();
     if($('#list')) {list(); refreshInbox();} else render();
     toast(remove?'Application deleted':'Application saved');
   } catch(error){
     if(!modal.open) return toast(error.message);
     let warning=form.querySelector('[role=alert]');
     if(!warning){warning=document.createElement('p'); warning.setAttribute('role','alert'); form.prepend(warning);}
     warning.textContent=error.message;
   } finally {button.disabled=false;}
 };
}
document.addEventListener('click',async e=>{
 if(e.target.closest('aside a,#shade')) document.body.classList.remove('open');
 const button=e.target.closest('button');
 if(!button) return;
 const data=button.dataset;
 if(data.edit || data.delete) editor(jobs.find(j=>j.id===Number(data.edit||data.delete)),!!data.delete);
 if(data.action==='logout') logout();
 if(data.action==='retry') render();
 if(data.action==='add') editor();
 if(data.action==='cancel') modal.close();
 if(data.action==='menu') document.body.classList.add('open');
 if(data.read || data.dismiss){
   button.disabled=true;
   try {
     await api('notifications/'+(data.read ? data.read+'/read' : data.dismiss),data.read?'PUT':'DELETE');
     await refreshInbox();
   } catch(error){toast(error.message);}
   finally {button.disabled=false;}
 }
});
window.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open');});
window.addEventListener('hashchange',render);
render();
