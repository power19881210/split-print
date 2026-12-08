const fs=require('fs');
const esc=s=>s.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
let h=fs.readFileSync('src/app.html','utf8');
const rep=(k,f)=>{ const c=esc(fs.readFileSync(f,'utf8')); h=h.split(k).join('').replace('<script></script>','__X__'); return c; };
const libs=[['/*PDFLIB*/','node_modules/pdf-lib/dist/pdf-lib.min.js'],['/*PDFJS*/','node_modules/pdfjs-dist/build/pdf.min.js'],['/*PDFWORKER*/','node_modules/pdfjs-dist/build/pdf.worker.min.js']];
for(const [k,f] of libs){ const c=esc(fs.readFileSync(f,'utf8')); const i=h.indexOf(k); h=h.slice(0,i)+c+h.slice(i+k.length); }
h=h.split('\uFFFD').join('\\uFFFD');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',h);
console.log('size',(h.length/1024/1024).toFixed(2),'MB');
