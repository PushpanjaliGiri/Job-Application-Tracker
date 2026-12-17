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
const sections = {
 dashboard: ['See your progress', 'Review submitted applications, interviews and offers in one place. The dashboard shows your latest five applications alongside conversion rates.', 'How rates work', 'Each rate counts distinct applications that reached the milestone and divides by all applications outside Saved. Scheduled interviews count toward interview conversion.'],
 applications: ['Track applications', 'Keep company details, salary, posting links and personal notes together. Search by company, role or location and filter by status.', 'Application stages', 'Save a listing for later or record your progress through Applied, Shortlisted, Assessment, Interview, Offered, Rejected and Withdrawn.'],
 schedule: ['Plan interviews', 'Browse the monthly interview calendar and review upcoming follow-ups and deadlines. Select an interview to edit the application or change its date.', 'Reminder timing', 'Interview reminders appear within 24 hours of the appointment. Deadline reminders start the day before. Follow-ups appear on their due date.'],
 notifications: ['Stay up to date', 'The notification bell counts unread reminders and application status changes. Mark an item as read or dismiss it when you finish.', 'In-app reminders', 'The local server checks dates every minute while running. Dismissing an alert keeps it from reappearing during the next check.'],
 analytics: ['Explore insights', 'See how applications are distributed across stages and how many you submitted each day.', 'Your records', 'Charts use the applications saved to your own account. This public preview contains no account data or sample results.'],
 settings: ['Manage your workspace', 'Register or sign in on your computer to access your personal workspace. The public preview does not collect credentials.', 'Gmail · Coming Soon', 'Email integration is planned for a future release. You can track applications manually without connecting an inbox.']
};
const select = selector => document.querySelector(selector);
const menu = select('.mobile');
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
select('nav').innerHTML = Object.entries(pages).map(([id,label]) =>
  `<a href="#${id}">${icon(id)}${label}</a>`).join('');
select('.cards').innerHTML = [
  ['applications','Keep roles, notes and progress together.'],
  ['schedule','See interviews and follow-ups in one place.'],
  ['analytics','Review your application trends.']
].map(([id,text]) => `<a href="#${id}"><i>${icon(id)}</i><h2>${sections[id][0]}</h2>${text}</a>`).join('');

function toggleMenu(open) {
  document.body.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
function renderPreview() {
  toggleMenu(false);
  const route = location.hash.slice(1);
  const id = Object.hasOwn(pages,route) ? route : ['setup','login','register'].includes(route) ? 'setup' : 'home';
  document.title = (pages[id] || 'Local setup') + ' | Job Application Tracker';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  select('#home').hidden = id !== 'home';
  select('#setup').hidden = id !== 'setup';
  const feature = select('#feature');
  feature.hidden = !Object.hasOwn(sections,id);
  if (!feature.hidden) {
    const [title,summary,subtitle,detail] = sections[id];
    feature.innerHTML = `<div class="panel">
      <span class="eyebrow">${pages[id]} · Requires local execution</span>
      <h1>${title}</h1><p>${summary}</p>
      <h2>${subtitle}</h2><p>${detail}</p>
      <div class="actions"><a class="btn" href="#setup">Run locally ${icon('arrow')}</a><a href="#home">Back home</a></div>
    </div>`;
  }
  select('main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
menu.onclick = () => toggleMenu(!document.body.classList.contains('open'));
select('#shade').onclick = select('aside').onclick = () => toggleMenu(false);
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && document.body.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
window.addEventListener('hashchange',renderPreview);
renderPreview();
