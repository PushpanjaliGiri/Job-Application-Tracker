const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync('frontend/js/app.js','utf8');
const nodes = {};
function element(selector){
 return nodes[selector] ??= {
   innerHTML:'',
   insertAdjacentHTML(_,html){this.innerHTML+=html;},
   setAttribute(name,value){this[name]=value;}
 };
}
const charts=[];
const context=vm.createContext({
 document:{querySelector:element,addEventListener(){}},window:{addEventListener(){}},
 setInterval(){}, Chart:class {constructor(_,options){charts.push(options.data.datasets[0].data);}}
});
const run=code=>vm.runInContext(code,context);
run(source.slice(0,source.lastIndexOf('render();')));
run(`jobs=[
 {id:1,company:'A&B',status:'Offered',interview:'2027-01-09T11:30',date:'2026-12-01'},
 {id:2,status:'Applied'}, {id:3,status:'Saved'}, {id:4,status:'Rejected',interviewed:true}
];dashboard();`);
assert.match(nodes.main.innerHTML,/66.7% interview/);
assert.match(nodes.main.innerHTML,/33.3% offer/);
assert.deepEqual([...charts[0]],[1,1,0,0,0,1,1,0]);
assert.deepEqual([...charts[1]],[1]);
run('month=new Date(2026,11,1);schedule()');
const calendar=nodes['#calendar'];
assert.doesNotMatch(calendar.innerHTML,/11:30/);
calendar.onclick({target:{dataset:{step:'1'}}});
assert.match(calendar.innerHTML,/January 2027/);
assert.match(calendar.innerHTML,/11:30 A&amp;B/);
run("notices=[{id:1,message:'Follow-up',read:false},{id:2,message:'Deadline',read:true}];updateBell();notifications();settings()");
assert.equal(nodes['.bell b'].textContent,1);
assert.match(nodes['#inbox'].innerHTML,/data-read="1"/);
assert.doesNotMatch(nodes['#inbox'].innerHTML,/data-read="2"/);
assert.match(nodes['#inbox'].innerHTML,/data-dismiss="2"/);
assert.match(nodes.main.innerHTML,/Gmail .* Coming Soon/);
nodes.main.innerHTML='';
run('jobs=[];dashboard()');
assert.doesNotMatch(nodes.main.innerHTML,/NaN|Infinity/);
console.log('Dashboard, charts, calendar, inbox, bell and Gmail checks passed');
