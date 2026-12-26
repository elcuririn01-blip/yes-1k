'use strict';
const templates=[
 ['Instalação Split 12.000 BTU','un',1,90,420,'portao'],
 ['Instalação Split 9.000 BTU','un',1,80,380,'portao'],
 ['Instalação Split 18.000 BTU','un',1,110,500,'portao'],
 ['Instalação Split 24.000 BTU','un',1,130,600,'portao'],
 ['Instalação Split 30.000 BTU','un',1,150,700,'portao'],
 ['Instalação cassete','un',1,200,820,'estrutura'],
 ['Instalação piso-teto','un',1,180,750,'estrutura'],
 ['Higienização','un',1,30,150,'solda'],
 ['Manutenção preventiva','un',1,35,180,'ferramentas'],
 ['Manutenção corretiva','un',1,0,220,'ferramentas'],
 ['Desinstalação','un',1,0,220,'portao'],
 ['Visita técnica','un',1,0,100,'tempo'],
 ['Linha frigorígena','m',1,80,30,'estrutura'],
 ['Dreno','m',1,12,20,'ferramentas'],
 ['Troca de suporte','un',1,100,120,'ferramentas'],
 ['Serviço personalizado','un',1,0,0,'calculo']
];
const extraRows=[['Linha isolada por metro',80,'mat'],['Suporte da condensadora',100,'mat'],['Deslocamento',60,'mo'],['Ajudante',120,'mo']];
const surprises=[['Acesso difícil',150],['Metro extra de linha',80],['Retirada do aparelho antigo',220],['Nova visita',100],['Outro imprevisto',0]];
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const plusDays=(day,count)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+Number(count));return dateKey(d)};
const brDate=d=>d?d.split('-').reverse().join('/'):'';
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function amount(value){
 const s=String(value).trim().replace(/\s|R\$/gi,'');
 if(!s)return 0;
 if(!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(s)&&!/^\d+\.\d{1,2}$/.test(s))return NaN;
 const n=Number(/^\d+\.\d{1,2}$/.test(s)?s:s.replaceAll('.','').replace(',','.'));
 return n<=99999999?n:NaN;
}
// Preços informados só valem para este pedido.
function spokenCosts(s){
 const money='(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?![\\d.,]*\\d|\\s*(?:metros?\\b|m\\b|btus?\\b|%|aparelhos?\\b|unidades?\\b|splits?\\b|centavos?\\b))';
 const currency='(?:\\s*reais?\\b|\\s*real\\b)?';
 const rate='(?:por metro|o metro|ao metro|cada metro|/\\s*m\\b|por aparelho|por unidade|cada\\b)';
 const labels={
 mat:'materiais|material',mo:'mao de obra|mao-de-obra|servico de instalacao|instalacao',
 copper:'tubulacao(?: de cobre)?|cobre|linha(?: isolada| frigorigena)?|tubo(?: de cobre)?',
 support:'suporte(?: da condensadora)?',travel:'deslocamento|frete|transporte',helper:'ajudante|auxiliar',
 kit:'kit(?: de instalacao)?|fixadores|insumos'
 };
 const costs={};
 s=s.replace(/\b(?:cobre|tubulacao|linha)\s+\d+(?:[.,]\d+)?\s*(?:metros?|m)\b\s*(?:a|por)\s*/g,'cobre a ')
 .replace(/\binstalacao\s+de\s+(\d{4,6})(?!\d|\s*reais)/g,'servico $1 btus')
 .replace(/\binstalacao\s+(?=(?:9000|12000|18000|24000|30000)\b(?!\s*reais))/g,'servico ')
 .replace(/\b(?:cada metro|metro) de (?:cobre|linha|tubulacao)\s+(?:a |por |custa )?(?:r\$\s*)?(\d+(?:[.,]\d+)?)/g,'cobre $1 por metro')
 .replace(/\b(sem material|sem materiais)\b/g,'material 0 reais');

 for(const [k,label] of Object.entries(labels)){
  const prefix='\\b(?:'+label+')\\b';
  const forward=new RegExp(prefix+'\\s*[:=]?\\s*(?:a|por|de|custa|custou|fica|ficou|no valor de|valor de|sai por|a partir de)?\\s*(?:r\\$\\s*)?'+money+currency+'\\s*('+rate+')?');
  const reverse=new RegExp('(?:r\\$\\s*)?'+money+currency+'\\s+(?:de|em|para|pro|para o|para a|no|na|do|da)\\s+'+prefix);
  const m=forward.exec(s.replace(/kit de instalacao/g,'kit'))||reverse.exec(s);
  if(m&&Number.isFinite(amount(m[1])))costs[k]={value:amount(m[1]),unit:Boolean(m[2])};
 }
 const per=s.match(new RegExp('(?:r\\$\\s*)?'+money+currency+'\\s*(?:o metro|por metro|/m)\\s+de (?:cobre|linha|tubulacao)'));
 if(per)costs.copper={value:amount(per[1]),unit:true};
 return costs;
}
function parseBrief(text){
 const words={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900};
 let s=plain(text).replace(/vinte e quatro/g,'24').replace(/por cento/g,'%').replace(/\b[a-z]+\b/g,w=>Object.hasOwn(words,w)?words[w]:w)
 .replace(/\b([2-9]0) e (\d)\b/g,(_,a,b)=>+a + +b)
 .replace(/\b(\d00) e (\d{1,2})\b/g,(_,a,b)=>+a + +b)
 .replace(/\b(\d+)\s*mil(?: e)? (\d{3})\b/g,(_,a,b)=>+a*1000 + +b)
 .replace(/\bmil(?: e)? (\d{3})\b/g,(_,b)=>1000 + +b)
 .replace(/\bmil reais/g,'1000 reais')
 .replace(/(\d+) (?:real|reais) e (\d{1,2})(?: centavos?)?\b(?!\s*(?:metros?|aparelhos?|splits?|%|reais)\b)/g,(_,a,b)=>a+','+b.padStart(2,'0')+' reais')
 .replace(/(\d+) metros? e mei[oa]/g,'$1,5 metros').replace(/(\d+) virgula (\d+)/g,'$1,$2').replace(/(\d+)\s*(?:mil\b|\.000\b)/g,'$1000');
 const costs=spokenCosts(s);
 const btus=s.match(/\b(\d{1,6})\s*(?:btus?|b t us?)\b/)||s.match(/\b(?:split|inverter|ar[ -]?condicionado)(?: de)?\s*(\d{1,6})\b(?!\s*(?:metros?|m\b|reais))/) ||s.match(/\b(9000|12000|18000|24000|30000)\b/);
 const cap=btus?Number(btus[1])*(Number(btus[1])<100?1000:1):0;
 const metres=s.match(/(\d+(?:[.,]\d+)?)\s*(?:metros?|m)\b/);
 const units=s.match(/(\d+)\s*(?:aparelhos?|splits?|equipamentos?|unidades?|instalaco(?:es)|ares|maquinas?)\b/);
 const match=[/higien|limp/,/preventiv|revisao/,/manutencao|corretiv|consert|reparo/,/desinstal|retirada|remocao/,/visita|diagnostico/,/cassete|cassette/,/piso[ -]?teto/].findIndex(r=>r.test(s));
 const id=match>=0?[7,8,9,10,11,5,6][match]:/troca (?:de |do )?suporte/.test(s)?14:/^(?:.*?\b)?(?:troca|reparo|instalacao|instalar) (?:de |do |da |um )?dreno\b/.test(s)?13:/split|instal|ar[ -]?condicionado|btu|inverter/.test(s)?(cap?[12000,9000,18000,24000,30000].indexOf(cap):0):/dreno/.test(s)?13:/tubulacao|cobre|linha/.test(s)?12:/suporte/.test(s)?14:15;
 const client=text.replace(/\bcliente\s*:\s*/i,"cliente ").match(/(?:cliente|para|pra)\s+(?:(?:a|o|dona|senhor|senhora|sr\.?|sra\.?)\s+)*([\p{L}]+(?:\s+(?!(?:de|com|sem|para|material|materiais|suporte|cobre|deslocamento|ajudante|mão|colocar|troca|desinstalar|instalar|fazer|split|ar|instala\w*|instalação|limpeza|manutenção|higienização|um|uma|dois|duas|três|no|na|margem)\b)[\p{L}]+){0,2})/iu);
 const val=re=>{const m=s.match(re);return m?amount(m[1]):null};
 return {id:id<0?15:id,client:client&&!/^(instalar|instalacao|limpeza|higienizacao|split|troca|manutencao|fazer|um|uma)\b/.test(plain(client[1]))?client[1]:'',qty:id===12||id===13?amount(metres?.[1]||1):Number(units?.[1]||1),meters:/sem (?:a )?(?:linha|tubulacao|cobre)/.test(s)?0:metres?amount(metres[1]):3,
 support:/suporte/.test(s)&&!/sem (?:o )?suporte/.test(s),travel:/deslocamento|frete|transporte/.test(s)&&!/sem (?:o )?(?:deslocamento|frete|transporte)/.test(s),helper:/ajudante|auxiliar/.test(s)&&!/sem (?:o )?(?:ajudante|auxiliar)/.test(s),
 margin:val(/(?:margem|lucro)(?: de)?\s*(\d+(?:[.,]\d+)?)/)??val(/(\d+(?:[.,]\d+)?)\s*%/),
 costs,mat:costs.mat?.value,mo:costs.mo?.value,
 notes:cap&&id>=5?'Capacidade informada: '+cap+' BTU':''};
}
function missingPrices(o){return o.rows.filter(r=>String(r.price??'').trim()==='').length}
function totals(o){
 if(missingPrices(o)||o.rows.some(r=>!(amount(r.qty)>0)))return null;
 const raw=o.rows.map(r=>round(amount(r.qty)*amount(r.price)));
 const cost=round(raw.reduce((a,b)=>a+b,0)),margin=amount(o.margin);
 if(!isFinite(cost)||!isFinite(margin)||margin>=100||raw.some(n=>n<0))return null;
 const total=round(cost/(1-margin/100));
 if(!Number.isSafeInteger(Math.round(total*100)))return null;
 const prices=raw.map(n=>round(n/(1-margin/100)));
 if(cost>0){
  let correction=Math.round(total*100)-prices.reduce((a,b)=>a+Math.round(b*100),0);
  for(const i of raw.map((_,i)=>i).sort((i,j)=>raw[j]-raw[i])){
   if(!correction)break;
   const delta=Math.max(-Math.round(prices[i]*100),correction);
   prices[i]=round(prices[i]+delta/100);correction-=delta;
  }
 }
 const sum=t=>round(o.rows.reduce((v,r,i)=>v+(r.kind===t?prices[i]:0),0));
 return {cost,total,profit:round(total-cost),prices,mat:sum('mat'),mo:sum('mo'),extra:sum('extra')};
}
