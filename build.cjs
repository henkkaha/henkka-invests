const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
if (process.argv.length!==2)throw Error('Use node build.cjs to build the sample.');
const fonts=read('dashboard.css').replace(/url\((fonts\/[^)]+)\)/g,(_,name)=>'url(data:font/woff;base64,'+fs.readFileSync(name).toString('base64')+')');
const template=read('frame.html').replace('/*CSS*/',()=>fonts+'\n/*\n'+read('fonts/OFL.txt')+'\n*/').replace('/*ADAPTER*/',()=>read('adapter.js')).replace('/*APP*/',()=>read('app.js'));
fs.writeFileSync('index.html',template.replace('/*INPUT*/',()=>read('demo.js')));
