process.chdir(__dirname)
const fs=require('fs'),vm=require("vm"),read=f=>fs.readFileSync(f,'utf8'),assert=require('node:assert')
let ctx={window:{OFERTA:{checkout:'',preco:'29,90',precoDe:'197'},jspdf:require('./app/vendor/pdf.js')},document:{querySelector:()=>null},location:{protocol:'file:'},console,File,assert,Event}
vm.runInNewContext(read("app/servicos.js")+read("app/propostas.js").split("document.addEventListener")[0]+ `
const field={value:'',dispatchEvent(){}},button={},info={};
document.querySelector=x=>x==='#micInfo'?info:x==='[name=brief]'?field:button;
window.SpeechRecognition=class{start(){assert.equal(this.lang,'pt-BR');this.onresult({results:[[{transcript:'Para Márcia, instalar split de doze mil BTUs com três metros de cobre e suporte.'}]]})} abort(){}};
dictate();stopSpeech();assert.equal(totals(fresh(parseBrief(field.value))).total,850)
for(const [t,id,total] of [['Para Márcia, instalar split de doze mil BTUs com três metros de cobre e suporte.',0,850],['instalar split 12.000 BTU com quatro metros e suporte',0,930],['split de 12000 BTUs com suporte margem vinte por cento',0,1062.5],['limpeza de dois aparelhos',7,360],['instalação de nove mil btus sem suporte',1,700],['visita técnica',11,100],['split de vinte e quatro mil BTUs',3,970],['split 18 mil com 3 metros e meio',2,890]]){
 const p=parseBrief(t),o=fresh(p),a=totals(o);console.log(p.client,id,p.id,a.total);assert.equal(p.id,id);assert.equal(a.total,total);assert(editor(o).length>1000);o.id=1;assert(documentFile(o).size>1000)}
`,{...ctx})
vm.runInNewContext(read("app.js").split('const app = document')[0]+`
for(let step of STEPS){if(step.skip?.())continue;let html=step.render({state});console.log(step.id,html.length);assert(html.length>50);assert(!/serralh|portão|galvite|metalon|undefined/i.test(html));state.step++}
`,{...ctx})




