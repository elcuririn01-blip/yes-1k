const http=require('http'),fs=require('fs'),path=require('path')
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',woff2:'font/woff2',png:'image/png',webmanifest:'application/manifest+json',txt:'text/plain'}
const server=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://localhost'),name=u.pathname
 if(name==='/quiz'||name==='/quiz/')return res.writeHead(302,{Location:'/'+u.search}).end()
 if(name==='/app')return res.writeHead(302,{Location:'/app/'+u.search}).end()
 if(name.endsWith('/'))name+='index.html'
 const mime=types[name.split('.').pop()]
 if(!mime||!/^\/[a-zA-Z0-9._/-]+$/.test(name)||name.includes('..'))return res.writeHead(404).end()
 fs.readFile(path.join(__dirname,name),(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache'}).end(b))
})
const host='127.0.0.1'
let port=Number(process.env.PORT||5186)
server.on('error',err=>{
 if(err.code==='EADDRINUSE' && port<5200){server.listen(++port,host);return}
 console.error(err.message);process.exitCode=1
})
server.on('listening',async()=>{
 const root='http://'+host+':'+server.address().port
 try{
 const checks=['/','/app/','/quiz','/app','/app.js','/app/propostas.js','/app/servicos.js','/app/oficina.js','/app/vendor/pdf.js','/app/demonstracao.html','/assets/antes.jpg','/assets/depois.jpg','/style.css','/app/oficina-app.css']
 for(const route of checks){
  const res=await fetch(root+route,{signal:AbortSignal.timeout(4000)})
  if(!res.ok||!(await res.arrayBuffer()).byteLength)throw Error(route+' '+res.status)
 }
 console.log('Quiz: '+root+'/\nAplicativo: '+root+'/app/\nMantenha esta janela aberta enquanto usa o aplicativo.')
 if(process.argv.includes('--check')){server.close();return}
 if(process.argv.includes('--abrir')){
  const {spawn}=require('node:child_process')
  for(const route of ['/app/','/']) spawn('explorer.exe',[root+route],{windowsHide:true}).on('error',()=>console.log('Abra '+root+route))
 }
 }catch(err){console.error('Erro ao iniciar:',err.message);server.close();process.exitCode=1}
})
server.listen(port,host)
