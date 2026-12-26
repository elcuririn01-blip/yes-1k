process.chdir(__dirname)
const fs=require('fs'),vm=require("vm"),read=f=>fs.readFileSync(f,'utf8'),assert=require('node:assert')
let ctx={window:{OFERTA:{checkout:'',preco:'29,90',precoDe:'197'},jspdf:require('./app/vendor/pdf.js')},document:{querySelector:()=>null},location:{protocol:'file:'},console,File,assert,Event}
vm.runInNewContext(read("app/servicos.js")+read("app/propostas.js").split("document.addEventListener")[0]+ `

assert.equal(totals(fresh()),null)
assert.equal(missingPrices(fresh()),3)
assert.equal(totals(fresh(parseBrief(exampleBrief))).total,850)
for(const [text,expected] of [
 ['Para João, split de 12000 btus, material quatrocentos e trinta reais e mão de obra quatrocentos e vinte reais',850],
 ['split 18 mil, R$ 1.200,50 de material e 450 de mão de obra, ajudante 100 reais',1750.5],
 ['split 9000 btus, material 200, mão de obra 300, margem 20%',625],
 ['limpeza de dois aparelhos, material 20 por aparelho, mão de obra 150 por aparelho',340],
 ['instalação de split, kit 90, cobre 3 metros a 70 reais por metro, mão de obra 400 reais',700],
 ['split, kit 90, 3 metros de cobre a 75 reais e cinquenta centavos por metro, mão de obra 400 reais',716.5],
 ['split 12 mil, material 350 com suporte, mão de obra 300 e deslocamento 50',700],
 ['limpeza sem material mão de obra 150 reais',150],
 ['split kit 80 reais, 4 metros de cobre a 60 reais o metro, suporte 110, mão de obra 400, deslocamento 50, ajudante 120',1000]
]){
 const o=fresh(parseBrief(text))
 assert.equal(totals(o)?.total,expected,text+' '+JSON.stringify(o.rows))
}
assert.equal(parseBrief('instalação de 12 mil BTUs').mo,null)
const custom=fresh();custom.simple=true;custom.rows=packageRows(custom);assert.equal(custom.rows.length,2)
custom.rows[0].price='200';custom.rows[1].price='400';assert.equal(totals(custom).total,600)
data.prices=templates.map(t=>t.slice(3,5));data.extras=extraRows.map(r=>r[1])
assert.equal(totals(fresh(parseBrief('split 12000, mão de obra 500'))).total,830)
assert.equal(data.prices[0][1],420)
console.log('Preços manuais, por áudio e da tabela OK')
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




