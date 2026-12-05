const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
function setup(){
 const dom=new JSDOM('<select id="language"><option value="ar">العربية</option><option value="en">English</option><option value="de">Deutsch</option></select><main><p>طريقة استلام الطلب</p></main>',{url:'https://damascus-shop.com/',runScripts:'outside-only'}),w=dom.window;
 const frames=new Map();let sequence=0,walks=0;
 w.requestAnimationFrame=fn=>{frames.set(++sequence,fn);return sequence;};
 w.cancelAnimationFrame=id=>frames.delete(id);
 const original=w.document.createTreeWalker.bind(w.document);
 w.document.createTreeWalker=(...args)=>{walks++;return original(...args);};
 w.eval(fs.readFileSync('i18n.js','utf8'));
 return {dom,w,frames,walks:()=>walks,flush(){const pending=[...frames.values()];frames.clear();for(const fn of pending)fn();}};
}
const mutations=()=>new Promise(resolve=>setImmediate(resolve));
test('repeated DOM updates share one translation pass and include late content',async()=>{
 const a=setup(),before=a.walks(),main=a.w.document.querySelector('main');
 main.append(a.w.document.createElement('span'));await mutations();
 main.append(a.w.document.createElement('span'));await mutations();
 main.append(a.w.document.createElement('span'));await mutations();
 assert.equal(a.frames.size,1);assert.equal(a.walks(),before);
 a.flush();assert.equal(a.walks(),before+1);a.dom.window.close();
});
test('language changes are immediate, cancel pending work and restore Arabic source',async()=>{
 const a=setup(),p=a.w.document.querySelector('p');
 p.after(a.w.document.createElement('span'));await mutations();assert.equal(a.frames.size,1);
 a.w.ShahinI18n.setLanguage('de');assert.equal(a.frames.size,0);
 assert.equal(p.textContent,'Lieferung oder Abholung');assert.equal(a.w.document.documentElement.dir,'ltr');
 a.w.ShahinI18n.setLanguage('ar');assert.equal(p.textContent,'طريقة استلام الطلب');assert.equal(a.w.document.documentElement.dir,'rtl');
 a.dom.window.close();
});
