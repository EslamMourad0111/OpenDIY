// Search operates on bilingual catalogue data; results never depend on HTML content.
import {catalog} from './searchCatalog.js';
import {courses,workshops} from './courseCatalog.js';
export const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ـ/g,'').replace(/[^\p{L}\p{N}_]+/gu,' ').trim();
const score=(q, row)=>{
 const name=normalize(row.name.join(' ')), words=normalize(row.text), tokens=normalize(q).split(' ').filter(Boolean);
 if(!tokens.length||!tokens.every(t=>words.includes(t)))return -1;
 return tokens.reduce((n,t)=>n+(name.includes(t)?4:1),0)+(name.includes(normalize(q))?10:0);
};
export function searchLocal(input){
 if(!normalize(input)||input.trim().startsWith('@'))return {products:[],projects:[],courses:[]};
 const q=input.trim();const projectRows=catalog.map(r=>({
 id:r.slug,model:r.slug,index:r.id,name:[r.ar.name,r.en.name],ar:r.ar,en:r.en,
 text:[r.slug,r.keywords,'منتج منتجات طقم خامات مجسم جاهز product products kit ready made model مشروع مشاريع ورشة project projects build workshop 3d',...['ar','en'].flatMap(l=>[r[l].name,r[l].category,r[l].summary])].join(' ')}));
 const courseRows=[...courses,...workshops].map(c=>({
 id:c.id, model:c.model,name:[c.title.ar,c.title.en],ar:{name:c.title.ar,summary:c.intro?.ar||c.tools.ar,category:c.lessons?'كورس':'ورشة DIY'},en:{name:c.title.en,summary:c.intro?.en||c.tools.en,category:c.lessons?'Course':'DIY workshop'},text:[c.id,c.title.ar,c.title.en,c.intro?.ar,c.intro?.en,c.tools.ar,c.tools.en,'كورس كورسات ورشة دورات تعلم course courses workshop learning',...(c.lessons||[]).flatMap(l=>[l.title.ar,l.title.en])].join(' ')}));
 const find=rows=>rows.map(r=>({...r,score:score(q,r)})).filter(r=>r.score>=0).sort((a,b)=>b.score-a.score);
 const matching=find(projectRows);
 return {products:matching,projects:matching,courses:find(courseRows)};
}
