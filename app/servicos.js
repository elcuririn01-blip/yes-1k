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
function parseBrief(text){
 const words={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900};
 let s=plain(text).replace(/vinte e quatro/g,'24').replace(/por cento/g,'%').replace(/\b[a-z]+\b/g,w=>Object.hasOwn(words,w)?words[w]:w)
 .replace(/\b(\d00) e (\d{1,2})\b/g,(_,a,b)=>+a + +b).replace(/\b(\d+0) e (\d)\b/g,(_,a,b)=>+a + +b)
 .replace(/(\d+) metros? e mei[oa]/g,'$1,5 metros').replace(/(\d+) virgula (\d+)/g,'$1,$2').replace(/(\d+)\s*(?:mil\b|\.000\b)/g,'$1000');
 const btus=s.match(/\b(\d{1,6})\s*(?:btus?|b t us?)\b/)||s.match(/\b(?:split|inverter|ar[ -]?condicionado)(?: de)?\s*(\d{1,6})\b/)||s.match(/\b(9000|12000|18000|24000|30000)\b/);
 const cap=btus?Number(btus[1])*(Number(btus[1])<100?1000:1):0;
 const metres=s.match(/(\d+(?:[.,]\d+)?)\s*(?:metros?|m)\b/);
 const units=s.match(/(\d+)\s*(?:aparelhos?|splits?|equipamentos?|unidades?|instalaco(?:es)|ares|maquinas?)\b/);
 const match=[/higien|limp/,/preventiv|revisao/,/manutencao|corretiv|consert|reparo/,/desinstal|retirada|remocao/,/visita|diagnostico/,/cassete|cassette/,/piso[ -]?teto/].findIndex(r=>r.test(s));
 const id=match>=0?[7,8,9,10,11,5,6][match]:/troca (?:de |do )?suporte/.test(s)?14:/^(?:.*?\b)?(?:troca|reparo|instalacao|instalar) (?:de |do |da |um )?dreno\b/.test(s)?13:/split|instal|ar[ -]?condicionado|btu|inverter/.test(s)?(cap?[12000,9000,18000,24000,30000].indexOf(cap):0):/dreno/.test(s)?13:/tubulacao|cobre|linha/.test(s)?12:/suporte/.test(s)?14:15;
 const client=text.replace(/\bcliente\s*:\s*/i,"cliente ").match(/(?:cliente|para|pra)\s+(?:(?:a|o|dona|senhor|senhora|sr\.?|sra\.?)\s+)*([\p{L}]+(?:\s+(?!(?:de|com|sem|para|colocar|troca|desinstalar|instalar|fazer|split|ar|instala\w*|instalação|limpeza|manutenção|higienização|um|uma|dois|duas|três|no|na|margem)\b)[\p{L}]+){0,2})/iu);
 const val=re=>{const m=s.match(re);return m?amount(m[1]):null};
 return {id:id<0?15:id,client:client&&!/^(instalar|instalacao|limpeza|higienizacao|split|troca|manutencao|fazer|um|uma)\b/.test(plain(client[1]))?client[1]:'',qty:id===12||id===13?amount(metres?.[1]||1):Number(units?.[1]||1),meters:/sem (?:a )?(?:linha|tubulacao|cobre)/.test(s)?0:metres?amount(metres[1]):3,
 support:/suporte/.test(s)&&!/sem (?:o )?suporte/.test(s),travel:/deslocamento/.test(s)&&!/sem (?:o )?deslocamento/.test(s),helper:/ajudante/.test(s)&&!/sem (?:o )?ajudante/.test(s),
 margin:val(/(?:margem|lucro)(?: de)?\s*(\d+(?:[.,]\d+)?)/)??val(/(\d+(?:[.,]\d+)?)\s*%/),
 mat:val(/materia(?:l|is)(?: de| por| custa| custou)?\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d+)?)/),mo:val(/mao de obra(?: de| por| custa)?\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d+)?)/),
 notes:cap&&id>=5?'Capacidade informada: '+cap+' BTU':''};
}
function totals(o){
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
