const fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const tracks=Object.fromEntries(['home','ride','lake','storm'].map(k=>[k,fs.readFileSync('assets/'+k+'.mp3').toString('base64')]));
fs.writeFileSync('tracks.js','const scoreTracks='+JSON.stringify(tracks)+';');
const img=name=>'data:image/png;base64,'+fs.readFileSync('assets/'+name+'.png').toString('base64');
fs.writeFileSync('textures.js',['earth','sky','brocade','materials','faces','lords','river'].map(key=>"document.getElementById('"+key+"').src='"+img(['sky','faces','lords','river'].includes(key)?'cel-'+key:key)+"';").join('\n'));
if(process.argv.includes('--single')){
 let html=read('index.html').replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+read('game.css')+'</style>');
 html=html.replace(/<script src="(.+?)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
 // Reuse portrait URLs for the large backgrounds and their selection buttons.
 for(const k of ['cel-zhao','cel-guan','cel-zhang','cel-ma','cel-huang','cel-jiang','cel-yuan','cel-cao','cel-sun','cel-dong','cel-lu','cel-liu','cel-liang','cel-zhou','title'])html=html.replaceAll('assets/'+k+'.png',img(k));
 fs.writeFileSync('烽火三國.html',html);
}
