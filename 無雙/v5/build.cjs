const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const img=name=>'data:image/png;base64,'+fs.readFileSync('assets/'+name+'.png').toString('base64');
fs.writeFileSync('textures.js',['earth','sky','brocade','materials','faces'].map(key=>"document.getElementById('"+key+"').src='"+img(key)+"';").join('\n'));
if(process.argv.includes('--single')){
 let html=read('index.html').replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+read('game.css')+'</style>');
 html=html.replace(/<script src="(.+?)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
 // Reuse portrait URLs for the large backgrounds and their selection buttons.
 for(const k of ['zhao','guan','zhang','ma','huang','jiang','title'])html=html.replaceAll('assets/'+k+'.png',img(k));
 fs.writeFileSync('烽火三國.html',html);
}
