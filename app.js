{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COP=new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
const $f=v=>COP.format(Math.round(v||0)), nf=(v,d=2)=>(+v||0).toLocaleString('es-CO',{maximumFractionDigits:d});
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const clone=o=>JSON.parse(JSON.stringify(o));
const DEF={precios:[{e:6,p:70000},{e:8,p:110000},{e:10,p:130000},{e:19,p:440000}],corte:5000,iva:19,ivaOn:true,gan:40,comp:{Sencillo:40,Medio:50,Complejo:60},muComp:{Sencillo:35,Medio:40,Exigente:50},muMo:{Sencillo:30,Medio:40,Exigente:50},mu:{lamP:0,canP:0,bisP:0,tor:0,tra:0,mo:0},arm:0,silN:1,silP:18000,tra:30000,ref:20000,val:15,red:true,biz:{nit:'',tel:'',correo:'',dir:'Cali, Valle del Cauca',redes:'',resp:'Juan Girón',cond:'',logo:''}};
let cfg=clone(DEF), cots=[], q, mode=null, db=null, colRef=null, cfgRef=null;

function sug(A){return A<=35?6:A<=50?8:A<=75?10:19}
function nextNum(){let m=0;for(const c of cots){const n=parseInt(String(c.numero||'').replace(/\D/g,''))||0;if(n>m)m=n}return 'COT-'+String(m+1).padStart(4,'0')}
function muNew(){const M=Object.assign({},DEF.mu,cfg.mu||{}),MC=cfg.muComp||DEF.muComp,MM=cfg.muMo||DEF.muMo;return{on:false,exig:'Sencillo',gan:MC.Sencillo,moPct:MM.Sencillo,color:'',alto:80,det:'',lamN:0,lamP:M.lamP,canM:0,canP:M.canP,bisN:0,bisP:M.bisP,tor:M.tor,acc:0,cor:0,tra:M.tra,mo:0}}
function muCalc(m){if(!m||!m.on)return{t:0,L:[],mat:0,mo:0};const n=k=>+m[k]||0;
 const mat=[['Melamina ('+nf(n('lamN'),1)+' láminas × '+$f(n('lamP'))+')',n('lamN')*n('lamP')],['Madecanto ('+nf(n('canM'),1)+' m × '+$f(n('canP'))+')',n('canM')*n('canP')],['Bisagras ('+nf(n('bisN'),0)+' × '+$f(n('bisP'))+')',n('bisN')*n('bisP')],['Tornillos',n('tor')],['Otros accesorios',n('acc')]];
 const sm=mat.reduce((a,x)=>a+x[1],0),auto=m.moPct!==''&&m.moPct!=null,mo=auto?Math.round(sm*n('moPct')/100):n('mo');
 const L=[...mat,['Corte de melamina',n('cor')],['Transporte de madera',n('tra')],[auto?'Mano de obra ('+nf(n('moPct'),1)+'% de '+$f(sm)+' en materiales)':'Mano de obra (valor fijo)',mo]];
 return{t:L.reduce((a,x)=>a+x[1],0),L,mat:sm,mo}}
function normQ(o){if(!o.mu)o.mu=muNew();if(o.traOn==null)o.traOn=true;if(o.mu.gan==null){o.mu.gan=+o.gan||0;o.mu.exig='Personalizado'}if(o.mu.moPct===undefined)o.mu.moPct='';if(o.silN==null){o.silN=1;o.silP=+o.sil||0}if(o.arm==null)o.arm=0;return o}
function normCfg(c){c.muComp=Object.assign({},DEF.muComp,c.muComp||{});c.muMo=Object.assign({},DEF.muMo,c.muMo||{});c.biz=Object.assign({},DEF.biz,c.biz||{});if(c.silP==null&&c.sil!=null){c.silP=+c.sil;c.silN=1}return c}
function blank(){return {mu:muNew(),id:null,numero:mode==='cloud'?'':nextNum(),fecha:today(),cliente:{nombre:'',tel:'',correo:''},L:100,A:70,P:40,e:10,n:1,tapa:false,desc:true,man:false,piezas:[],precios:clone(cfg.precios),corte:cfg.corte,iva:cfg.iva,ivaOn:cfg.ivaOn,silN:cfg.silN,silP:cfg.silP,tra:cfg.tra,traOn:true,ref:cfg.ref,otr:0,arm:cfg.arm||0,comp:'Sencillo',gan:(cfg.comp||DEF.comp).Sencillo,red:cfg.red,obs:'',val:cfg.val,estado:'Pendiente'}}
function gen(){const n=+q.n||1,e=+q.e,L=+q.L,A=+q.A,P=+q.P,lp=q.desc?Math.round((P-2*e/10)*10)/10:P;
 q.piezas=[{d:'Frente y fondo',c:2*n,l:L,a:A,e},{d:'Laterales',c:2*n,l:lp,a:A,e},{d:'Base',c:n,l:L,a:P,e}];
 if(q.tapa)q.piezas.push({d:'Tapa',c:n,l:L,a:P,e});q.man=false}
const pM2=e=>(q.precios.find(x=>+x.e===+e)||{}).p;
function calc(){let vid=0,area=0,ml=0,miss=false;
 const rows=q.piezas.map(r=>{const m2=(+r.c||0)*(+r.l||0)*(+r.a||0)/10000,p=pM2(r.e);if(p==null)miss=true;const v=m2*(p||0);vid+=v;area+=m2;ml+=(+r.c||0)*2*((+r.l||0)+(+r.a||0))/100;return{m2,v}});
 const corte=ml*(+q.corte||0),subV=vid+corte,iva=q.ivaOn?subV*(+q.iva||0)/100:0,totV=subV+iva,ext=(+q.silN||0)*(+q.silP||0)+(q.traOn!==false?+q.tra||0:0)+(+q.ref||0)+(+q.otr||0)+(+q.arm||0),mu=muCalc(q.mu),costo=totV+ext+mu.t;
 const costoAc=totV+ext,ganMu=mu.t*(+(q.mu&&q.mu.gan)||0)/100;mu.gan=ganMu;mu.venta=mu.t+ganMu;
 let total=costoAc*(1+(+q.gan||0)/100)+mu.venta;if(q.red)total=Math.ceil(total/1000)*1000;
 return{rows,vid,area,ml,corte,subV,iva,totV,ext,mu,costo,costoAc,gan:total-costo,ganAc:total-costo-ganMu,ganMu,precioAc:total-mu.venta,total,miss}}

/* ---------- render ---------- */
function get(k){return k.split('.').reduce((o,p)=>o?.[p],q)}
function set(k,v){const ps=k.split('.');let o=q;while(ps.length>1)o=o[ps.shift()];o[ps[0]]=v}
function fillE(sel,val){sel.innerHTML=q.precios.map(x=>`<option value="${+x.e}"${+x.e===+val?' selected':''}>${+x.e} mm</option>`).join('')+(q.precios.some(x=>+x.e===+val)?'':`<option value="${+val}" selected>${+val} mm (sin precio)</option>`)}
function fillC(){const C=cfg.comp||DEF.comp;$('#selC').innerHTML=Object.keys(C).map(k=>`<option value="${esc(k)}">${esc(k)} (${nf(C[k],1)}%)</option>`).join('')+'<option value="Personalizado">Personalizado</option>';$('#selC').value=C[q.comp]!=null?q.comp:'Personalizado'}
function fillMu(){const C=cfg.muComp||DEF.muComp,s=$('#selMu');if(!s)return;s.innerHTML=Object.keys(C).map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')+'<option value="Personalizado">Personalizado</option>';s.value=C[q.mu?.exig]!=null?q.mu.exig:'Personalizado';const s2=$('#selMu2');if(s2){s2.innerHTML=s.innerHTML;s2.value=s.value}}
function bind(){fillC();fillMu();for(const el of $$('#v-cot [data-k]')){const v=get(el.dataset.k);if(el.type==='checkbox')el.checked=!!v;else if(el.id!=='selE'&&el.id!=='selC'&&el.id!=='selMu')el.value=v??''}fillE($('#selE'),q.e)}
function drawPz(){$('#pz').innerHTML=q.piezas.map((r,i)=>`<tr data-r="${i}"><td data-l="Pieza"><input data-f="d" value="${esc(r.d)}"></td><td data-l="Cant." class="r"><input data-f="c" type="number" inputmode="numeric" value="${esc(r.c)}" style="text-align:right"></td><td data-l="Largo cm" class="r"><input data-f="l" type="number" inputmode="decimal" step="0.1" value="${esc(r.l)}" style="text-align:right"></td><td data-l="Alto cm" class="r"><input data-f="a" type="number" inputmode="decimal" step="0.1" value="${esc(r.a)}" style="text-align:right"></td><td data-l="Espesor"><select data-f="e"></select></td><td data-l="Área m²" class="r num" data-o="m2"></td><td data-l="Valor" class="r num" data-o="v"></td><td><button class="x" data-del="${i}" aria-label="Quitar pieza">×</button></td></tr>`).join('')||'<tr><td colspan="8" class="empty">Sin piezas. Agrega una o vuelve a generar desde las medidas.</td></tr>';
 $$('#pz select').forEach((s,i)=>fillE(s,q.piezas[i].e))}
function tank(){const L=Math.max(+q.L||1,1),A=Math.max(+q.A||1,1),P=Math.max(+q.P||1,1),s=Math.min(300/(L+P*.6),180/(A+P*.35)),w=L*s,h=A*s,dx=P*s*.6,dy=P*s*.35,x0=(420-w-dx)/2,ty=(250-h-dy)/2+8,lv=h*.16,fy=ty+dy;
 const pt=a=>a.map(p=>p.join(',')).join(' ');
 $('#tk').innerHTML=`<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd3df" stop-opacity=".75"/><stop offset="1" stop-color="#1b7f93" stop-opacity=".9"/></linearGradient></defs>
 <rect x="${x0+dx}" y="${ty}" width="${w}" height="${h}" fill="#ffffff10" stroke="#bdeef3" stroke-opacity=".45"/>
 <polygon points="${pt([[x0,fy+h],[x0+dx,ty+h],[x0+dx+w,ty+h],[x0+w,fy+h]])}" fill="#0a3a45"/>
 <polygon points="${pt([[x0+w,fy+lv],[x0+dx+w,ty+lv],[x0+dx+w,ty+h],[x0+w,fy+h]])}" fill="#1e8fa1" opacity=".85"/>
 <polygon points="${pt([[x0,fy+lv],[x0+w,fy+lv],[x0+dx+w,ty+lv],[x0+dx,ty+lv]])}" fill="#8be6ee" opacity=".8"/>
 <rect x="${x0}" y="${fy+lv}" width="${w}" height="${h-lv}" fill="url(#wg)"/>
 <path d="M${x0+w*.12} ${fy+h-4}q6-${h*.25} 0-${h*.45}M${x0+w*.2} ${fy+h-4}q-5-${h*.2} 2-${h*.35}" stroke="#2f9e6a" stroke-width="3" fill="none"/>
 <path d="M${x0+w*.55} ${fy+h*.55}c8-8 22-8 28 0l7-5v10l-7-5c-6 8-20 8-28 0z" fill="#ef5f37"/>
 <rect x="${x0}" y="${fy}" width="${w}" height="${h}" fill="none" stroke="#e8fbfd" stroke-width="2"/>
 <path d="M${x0} ${fy}L${x0+dx} ${ty}M${x0+w} ${fy}L${x0+dx+w} ${ty}M${x0+w} ${fy+h}L${x0+dx+w} ${ty+h}" stroke="#e8fbfd" stroke-width="1.5"/>
 <text x="${x0+w/2}" y="${fy+h+18}" fill="#fff" font-size="13" text-anchor="middle">${nf(L,1)} cm largo</text>
 <text x="${x0-8}" y="${fy+h/2}" fill="#fff" font-size="13" text-anchor="end">${nf(A,1)}</text><text x="${x0-8}" y="${fy+h/2+15}" fill="#9fdbe2" font-size="11" text-anchor="end">alto</text>
 <text x="${x0+w+dx/2+10}" y="${fy+h-dy/2+16}" fill="#fff" font-size="13">${nf(P,1)} prof.</text>`}
function filasAc(c,pdf){const x=[['Siliconas ('+nf(q.silN,0)+' × '+$f(q.silP)+')',(+q.silN||0)*(+q.silP||0)],['Transporte',q.traOn!==false?+q.tra||0:0],['Refuerzos',+q.ref||0],['Otros',+q.otr||0],['Armado y pegado',+q.arm||0]].filter(r=>r[1]);
 return[['Vidrio templado ('+nf(c.area,3)+(pdf?' m2)':' m²)'),c.vid],['Corte brillante ('+nf(c.ml,2)+' m × '+$f(q.corte)+')',c.corte],...(c.iva?[['IVA vidrio '+nf(q.iva,1)+'%',c.iva]]:[]),...x]}
function upd(){const c=calc();
 $$('#pz tr[data-r]').forEach((tr,i)=>{tr.querySelector('[data-o=m2]').textContent=nf(c.rows[i].m2,3);tr.querySelector('[data-o=v]').textContent=pM2(q.piezas[i].e)==null?'sin precio':$f(c.rows[i].v)});
 $('#tot').textContent=$f(c.total);
 $('#mini').innerHTML=(q.mu?.on?`<span>Acuario</span><span class="num">${$f(c.precioAc)}</span><span>Mueble</span><span class="num">${$f(c.mu.venta)}</span>`:`<span>Vidrio</span><span class="num">${nf(c.area,2)} m²</span>`)+`<span>Costo total</span><span class="num">${$f(c.costo)}</span><span>Ganancia total</span><span class="num">${$f(c.gan)}</span>`;
 const mOn=!!q.mu?.on,L=filasAc(c);
 $('#sum').innerHTML=L.map(([a,b])=>`<tr><td>${esc(a)}</td><td class="r num">${$f(b)}</td></tr>`).join('')
  +`<tr><td><b>Costo del acuario</b></td><td class="r num"><b>${$f(c.costoAc)}</b></td></tr><tr><td>Ganancia ${esc(nf(q.gan,1))}% · ${esc(q.comp||'Personalizado')}${q.red?' (con redondeo)':''}</td><td class="r num">${$f(c.ganAc)}</td></tr>`
  +`<tr class="t"><td>${mOn?'Precio del acuario':'TOTAL'}</td><td class="r num">${$f(mOn?c.precioAc:c.total)}</td></tr>`
  +(+q.arm?'':'<tr><td colspan="2" class="warn">Armado y pegado está en $0: si es mano de obra tuya o de un tercero, escríbela arriba (el valor por defecto se cambia en «Precios y datos»).</td></tr>')
  +(c.miss?'<tr><td colspan="2" class="warn">Hay piezas con un espesor sin precio. Agrégalo en «Precios y datos».</td></tr>':'');
 $('#sug').textContent='Espesor sugerido para '+nf(q.A,1)+' cm de alto: '+sug(+q.A)+' mm (guía orientativa; confirma con tu vidriero según el largo y el uso).';
 const on=!!q.mu?.on;$('#muBody').hidden=!on;$('#gpMu').hidden=!on;if(on)$('#selMu2').value=$('#selMu').value;
 if(on){$('#muSum').innerHTML=c.mu.L.map(([a,b])=>`<tr><td>${esc(a)}</td><td class="r num">${$f(b)}</td></tr>`).join('')+`<tr><td>Costo del mueble</td><td class="r num">${$f(c.mu.t)}</td></tr><tr><td>Ganancia ${esc(nf(q.mu.gan,1))}%</td><td class="r num">${$f(c.mu.gan)}</td></tr><tr class="t"><td>Precio del mueble</td><td class="r num">${$f(c.mu.venta)}</td></tr><tr><td>Total de la cotización (acuario ${$f(c.precioAc)} + mueble)</td><td class="r num"><b>${$f(c.total)}</b></td></tr>`;
  const t2=$('#muPct2');if(t2)t2.textContent='Mano de obra '+(q.mu.moPct===''?'fija':nf(q.mu.moPct,1)+' %')+' · Ganancia '+nf(q.mu.gan,1)+' %';
 $('#muPct').textContent='Mano de obra '+(q.mu.moPct===''?'valor fijo':nf(q.mu.moPct,1)+' %')+' · Ganancia '+nf(q.mu.gan,1)+' % — tocar para ajustar';$('#muWarn').textContent=((+q.mu.lamP>0||!(+q.mu.lamN)?'':'Falta el precio por lámina: ábrelo en «Precios unitarios» o ponlo en «Precios y datos». ')+(c.mu.t>0?'':'El mueble todavía no tiene costos: llena los materiales.')+(c.mu.t>0&&!c.mu.mo?' Sin mano de obra: escribe el % sobre los materiales.':'')+(+q.n>1?' Son '+q.n+' acuarios: escribe las cantidades de todos los muebles juntos.':'')).trim()}
 tank();dirty()}
function dirty(){$('#dirty').textContent=!q.id?'Cotización nueva, sin guardar':q._d?'Cambios sin guardar':'Guardada en la bitácora'}
function full(){bind();drawPz();upd();verSeg();soloVer()}
// Una cotización la edita una sola persona a la vez; las demás solo la ven y pueden sacar el PDF.
function soloVer(){const ro=!!q._ro;for(const el of $$('#v-cot input,#v-cot select,#v-cot textarea,#v-cot button'))if(!['bPdf','bNew','pdfDet'].includes(el.id))el.disabled=ro;
 $('#roMsg').hidden=!ro;$('#roMsg').textContent=ro?'🔒 '+q._ro+' está editando esta cotización. Puedes verla y sacar el PDF; para modificarla, espera a que termine.':''}
async function tomar(){const id=q.id;if(mode!=='cloud'||!id||!cots.some(c=>c.id===id))return;
 try{const r=await api('cot_tomar',{id});if(q.id!==id)return;const antes=q._ro;q._base=q._base||r.actualizado;q._ro=r.tomada?null:r.por;
  if(r.tomada&&antes)toast(r.actualizado!==q._base?'La otra persona terminó. Ábrela de nuevo desde la bitácora para ver la última versión.':'Ya puedes editar esta cotización.')
  if(!!antes!==!!q._ro)soloVer()}catch(e){}}
function soltar(id){if(mode==='cloud'&&id)fetch('api/index.php',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Sesion':Tok.get()},body:JSON.stringify({accion:'cot_soltar',id})}).catch(()=>{})}
setInterval(()=>{if(document.visibilityState==='visible'&&yo&&q.id)tomar()},60000);
addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&yo&&q.id)tomar()});
addEventListener('pagehide',()=>{if(q.id&&!q._ro)soltar(q.id)});
const fh=t=>{try{return new Date(t).toLocaleString('es-CO',{day:'2-digit',month:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit'})}catch(e){return t}};
async function verSeg(){const box=$('#cSeg'),id=q.id;if(!id||!cots.some(c=>c.id===id)){box.hidden=true;return}
 let L=[];try{L=mode==='cloud'?await api('cot_historial',{id}):(q.historial||[])}catch(e){L=null}
 if(q.id!==id)return;box.hidden=false;
 const c=cots.find(x=>x.id===id),ini=`<li><b>Creada</b> · ${esc(fh(c?.creado))}${c?._por?' · '+esc(nomDe(c._por)):''}</li>`;
 $('#seg').innerHTML=L==null?'<li class="hint">Sin conexión: no se pudo cargar el seguimiento.</li>':L.map(h=>`<li><b>${h.tipo==='estado'?'Cambio de estado':'Modificada'}</b> · ${esc(fh(h.fecha))}${h.por?' · '+esc(nomDe(h.por)):''}${h.motivo?`<div>Motivo: ${esc(h.motivo)}</div>`:''}${h.cambios?`<div class="c">${esc(h.cambios)}</div>`:''}</li>`).join('')+ini}

/* ---------- eventos del cotizador ---------- */
const regenKeys=['L','A','P','e','n','tapa','desc'];
$('#selMu2').addEventListener('change',ev=>{const s=$('#selMu');s.value=ev.target.value;s.dispatchEvent(new Event('input',{bubbles:true}))});
$('#v-cot').addEventListener('input',ev=>{const el=ev.target;
 if(el.id==='selMu2')return;
 if(el.type==='number'&&el.value!==''&&+el.value<0)el.value=0; // no se aceptan valores negativos
 if(el.dataset.k==='n'&&el.value!==''&&+el.value<1)el.value=1; // mínimo un acuario
 if(el.dataset.k){const k=el.dataset.k;let v=el.type==='checkbox'?el.checked:el.type==='number'||k==='e'?(el.value===''?'':+el.value):el.value;set(k,v);q._d=true;const C=cfg.comp||DEF.comp;
  if(k==='comp'&&C[v]!=null){q.gan=C[v];$('[data-k=gan]').value=q.gan}
  if(k==='gan'){const m=Object.keys(C).find(x=>+C[x]===+v);q.comp=m||'Personalizado';$('#selC').value=q.comp}
  const MC=cfg.muComp||DEF.muComp;
  if(k==='mu.exig'&&MC[v]!=null){const MM=cfg.muMo||DEF.muMo;q.mu.gan=MC[v];$('[data-k="mu.gan"]').value=q.mu.gan;if(MM[v]!=null){q.mu.moPct=MM[v];$('[data-k="mu.moPct"]').value=q.mu.moPct}}
  if(k==='mu.gan'){const m=Object.keys(MC).find(x=>+MC[x]===+v);q.mu.exig=m||'Personalizado';$('#selMu').value=q.mu.exig}
  if(regenKeys.includes(k)){if(!q.man){gen();drawPz()}else if(k==='e'){q.piezas.forEach(r=>r.e=v);drawPz()}}
  upd();return}
 const tr=el.closest('tr[data-r]');if(tr&&el.dataset.f){const r=q.piezas[+tr.dataset.r],f=el.dataset.f;r[f]=f==='d'?el.value:(el.value===''?'':+el.value);q.man=true;q._d=true;upd()}});
$('#v-cot').addEventListener('change',ev=>{if(ev.target.tagName==='SELECT'||ev.target.type==='checkbox')ev.target.dispatchEvent(new Event('input',{bubbles:true}))},true);
$('#pz').addEventListener('click',ev=>{const b=ev.target.closest('[data-del]');if(b){q.piezas.splice(+b.dataset.del,1);q.man=true;q._d=true;drawPz();upd()}});
$('#addP').onclick=()=>{q.piezas.push({d:'Pieza adicional',c:1,l:30,a:30,e:q.e});q.man=true;q._d=true;drawPz();upd()};
$('#regen').onclick=()=>{gen();q._d=true;drawPz();upd();toast('Piezas generadas desde las medidas')};
$('#bNew').onclick=()=>{const go=()=>{if(q.id&&!q._ro)soltar(q.id);q=blank();gen();full();scrollTo(0,0)};if(!q._d){go();return}
 $('#dlgT').textContent='Esta cotización tiene cambios sin guardar. ¿Empezar una nueva de todas formas?';$('#dlgY').textContent='Empezar nueva';$('#dlg').hidden=false;$('#dlgY').onclick=()=>{$('#dlg').hidden=true;$('#dlgY').textContent='Eliminar';go()}};
$('#bSave').onclick=()=>save(true);
$('#bPdf').onclick=pdf;

/* ---------- almacenamiento ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
function rec(){const c=calc(),o=clone(q);delete o._d;delete o._por;delete o._mod;o.sil=(+o.silN||0)*(+o.silP||0);o.total=c.total;o.area=c.area;o.costo=c.costo;o.actualizado=new Date().toISOString();return o}
const CMP=[['cliente.nombre','Cliente'],['cliente.tel','Teléfono'],['cliente.correo','Correo'],['fecha','Fecha'],['L','Largo (cm)'],['A','Alto (cm)'],['P','Profundidad (cm)'],['e','Espesor (mm)'],['n','Cantidad'],['tapa','Tapa'],['comp','Exigencia acuario'],['gan','Ganancia acuario (%)'],['ivaOn','Cobrar IVA'],['traOn','Transporte incluido'],['tra','Transporte ($)'],['ref','Refuerzos ($)'],['otr','Otros ($)'],['arm','Armado y pegado ($)'],['mu.on','Mueble'],['mu.exig','Exigencia mueble'],['mu.color','Color del mueble'],['mu.alto','Alto del mueble (cm)'],['mu.det','Detalle del mueble'],['mu.lamN','Láminas'],['mu.canM','Madecanto (m)'],['mu.bisN','Bisagras'],['mu.acc','Accesorios ($)'],['mu.moPct','Mano de obra mueble (%)'],['mu.gan','Ganancia mueble (%)'],['obs','Observaciones'],['val','Validez (días)']];
function cambiosDe(a,b){const g=(o,k)=>k.split('.').reduce((x,p)=>x?.[p],o),f=v=>v===true?'Sí':v===false?'No':v==null||v===''?'—':String(v);
 const out=[];for(const[k,l]of CMP){const x=g(a,k),y=g(b,k);if(f(x)!==f(y))out.push(l+': '+f(x)+' → '+f(y))}
 if(JSON.stringify(a.piezas||[])!==JSON.stringify(b.piezas||[])&&!out.some(t=>/Largo|Alto|Profundidad|Espesor|Cantidad|Tapa/.test(t)))out.push('Piezas de vidrio ajustadas a mano');
 if(Math.round(+a.total||0)!==Math.round(+b.total||0))out.push('Total: '+$f(a.total)+' → '+$f(b.total));
 return out}
const firma=o=>{const x=clone(o);for(const k of ['actualizado','_por','_mod','_ed','_d','_act','_edit','_base','_ro','historial','rev','revFecha','creado'])delete x[k];return JSON.stringify(x,Object.keys(x).sort())};
// Pide el motivo de una modificación; devuelve el texto o null si se cancela.
function pedirMotivo(cam){return new Promise(res=>{$('#mCam').textContent=cam.length?cam.join('\n'):'Sin cambios en los datos principales.';$('#mCam').style.whiteSpace='pre-line';$('#mMot').value='';$('#mErr').textContent='';$('#dlgM').hidden=false;setTimeout(()=>$('#mMot').focus(),50);
 $('#mOk').onclick=()=>{const m=$('#mMot').value.trim();if(m.length<3){$('#mErr').textContent='Escribe el motivo del cambio.';return}$('#dlgM').hidden=true;res(m)};
 $('#mNo').onclick=()=>{$('#dlgM').hidden=true;res(null)}})}
async function save(msg){if(!mode){toast('Espera un momento, conectando con el almacenamiento…');return false}
 if(q._ro){if(q._d){toast(q._ro+' está editando esta cotización.');return false}return true}
 if(!q.cliente.nombre.trim()){toast('Escribe el nombre del cliente antes de guardar');$('[data-k="cliente.nombre"]').focus();return false}
  const prev=q.id?cots.find(c=>c.id===q.id):null;
  if(prev&&!q._d)return true; // ya está guardada tal cual (por ejemplo, al volver a sacar el PDF)
  let motivo=null,cam=null;
  if(prev){const nueva=rec();cam=cambiosDe(prev,nueva);
   if(!cam.length){if(firma(prev)===firma(nueva)){q._d=false;dirty();return true} // se cambió algo y se dejó igual
    cam=['Otros ajustes de costos o piezas']}
   motivo=await pedirMotivo(cam);if(motivo==null)return false;q.rev=(+q.rev||0)+1;q.revFecha=today()}
  try{if(!q.id){q.id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);q.creado=new Date().toISOString()}
 if(mode==='cloud'&&!String(q.numero||'').trim()){q.numero=await Nube.numero();$('[data-k=numero]').value=q.numero}
 const o=rec();
 if(prev&&mode!=='cloud'){o.historial=[{fecha:new Date().toISOString(),por:'',tipo:'edicion',motivo,cambios:cam.join('\n')},...(prev.historial||[])];q.historial=o.historial}
 if(mode==='cloud'){await Nube.guardar(o,motivo,cam&&cam.join('\n'))}else{const i=cots.findIndex(c=>c.id===o.id);i<0?cots.push(o):cots[i]=o;if(!LS.set('acuamaro.cots',cots))throw{code:'quota_exceeded'};drawLog()}
  q._d=false;dirty();verSeg();if(msg)toast('Cotización '+q.numero+' guardada');return true}
 catch(e){if(prev){q.rev=Math.max(0,(+q.rev||1)-1)}if(mode==='cloud'&&!cots.some(c=>c.id===q.id)){q.id=null}if(e&&e.status===409){toast(e.message);tomar();return false}toast(e&&e.code==='quota_exceeded'?'La bitácora está llena: elimina cotizaciones antiguas.':mode==='cloud'?'No se pudo guardar en la nube. Revisa tu conexión.':'No se pudo guardar. Intenta de nuevo.');return false}}

/* ---------- PDF ---------- */
const clean=s=>String(s).normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim();
const DL={save:async({filename,data})=>{const pdf=/\.pdf$/i.test(filename),blob=data instanceof Blob?data:new Blob([data],{type:pdf?'application/pdf':filename.endsWith('.csv')?'text/csv;charset=utf-8':'application/json'});
 if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&navigator.canShare){try{const f=new File([blob],filename,{type:blob.type});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:filename});return{status:'saved'}}}catch(e){if(e&&e.name==='AbortError')throw{code:'declined'}}}
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return{status:'saved'}}};
const okLogo=s=>typeof s==='string'&&/^data:image\/(png|jpeg);base64,/.test(s);
function showLogo(){const l=cfg.biz?.logo,ok=okLogo(l);$('#hLogo').hidden=!ok;$('#hFish').style.display=ok?'none':'';if(ok)$('#hLogo').src=l;const pv=$('#logoPrev');if(pv){pv.hidden=!ok;$('#logoDel').hidden=!ok;if(ok)pv.src=l}}
$('#logoIn').onchange=ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;if(!/^image\/(png|jpeg)$/.test(f.type)){toast('Usa un logo en PNG o JPG');return}
 const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{let s=Math.min(1,600/Math.max(im.width,im.height)),out='';
  for(let i=0;i<4;i++){const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*s));cv.height=Math.max(1,Math.round(im.height*s));const x=cv.getContext('2d');
   if(f.type==='image/jpeg'||i>1){x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height)}x.drawImage(im,0,0,cv.width,cv.height);
   out=i>1?cv.toDataURL('image/jpeg',.85):cv.toDataURL('image/png');if(out.length<170000)break;s*=.7}
  cfg.biz.logo=out;showLogo();saveCfg(true)};im.onerror=()=>toast('No se pudo leer la imagen');im.src=r.result};r.readAsDataURL(f)};
$('#logoDel').onclick=()=>{cfg.biz.logo='';showLogo();saveCfg(true)};

async function pdf(){if(!window.jspdf){toast('El generador de PDF no cargó. Revisa tu conexión.');return}
 if(!(await save(false)))return;
 const c=calc(),det=$('#pdfDet').checked,{jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'letter'}),W=215.9,H=279.4,M=16,b=Object.assign({},DEF.biz,cfg.biz||{});
 const T=[11,60,73],AQ=[31,165,179],INK=[25,42,48],MU=[110,128,134],TI=[239,247,248],LN=[214,228,230];
 const tc=a=>Array.isArray(a)?d.setTextColor(...a):d.setTextColor(a),fs=(s,w)=>{d.setFont('helvetica',w||'normal');d.setFontSize(s)};
 const fd=s=>{const[a,m,x]=String(s).split('-');return x+'/'+m+'/'+a};
 const until=(()=>{const[a,m,x]=String(q.fecha).split('-').map(Number);const t=new Date(a,m-1,x+(+q.val||15));return String(t.getDate()).padStart(2,'0')+'/'+String(t.getMonth()+1).padStart(2,'0')+'/'+t.getFullYear()})();
 let y=0;
 // encabezado
 let lx=M;
 if(okLogo(b.logo)){try{const pr=d.getImageProperties(b.logo),r=pr.width/pr.height;let ih=20,iw=ih*r;if(iw>46){iw=46;ih=iw/r}d.addImage(b.logo,pr.fileType,M,11+(20-ih)/2,iw,ih);lx=M+iw+5}catch(e){lx=M}}
 else{d.setFillColor(...AQ);d.circle(M+10,21,10,'F');d.setFillColor(255,255,255);d.ellipse(M+8.6,21,5.6,3.4,'F');d.triangle(M+13,21,M+17.5,17.6,M+17.5,24.4,'F');d.setFillColor(...T);d.circle(M+5.6,20.3,.8,'F');lx=M+25}
 tc(T);fs(21,'bold');d.text('ACUAMARO',lx,20);tc(AQ);fs(10.5);d.text('Peces y Acuarios',lx,26);
 tc(INK);fs(17,'bold');d.text('Cotización',W-M,18.5,{align:'right'});fs(10);tc(MU);d.text('N.º '+q.numero,W-M,24.5,{align:'right'});if(+q.rev){fs(8.5);d.text('Revisión '+q.rev+(q.revFecha?' · '+q.revFecha.split('-').reverse().join('/'):''),W-M,29,{align:'right'})}
 const info=[b.nit&&'NIT '+b.nit,b.tel&&'Tel. '+b.tel,b.correo,b.dir,b.redes].filter(Boolean).join('   |   ');
 fs(8.5);tc(MU);if(info)d.text(d.splitTextToSize(info,W-2*M)[0],M,36);
 d.setDrawColor(...AQ);d.setLineWidth(.7);d.line(M,39.5,W-M,39.5);
 // fila de datos
 y=48;const col=[['Fecha de emisión',fd(q.fecha)],['Válida hasta',until],['Atendido por',(mode==='cloud'&&yo?nomDe(q._por||yo.email):b.resp)||b.resp||'Acuamaro']];
 col.forEach(([l,v],i)=>{const x=M+i*((W-2*M)/3);fs(8);tc(MU);d.text(l,x,y);fs(10.5,'bold');tc(INK);d.text(String(v),x,y+5.5)});
 // cajas cliente / acuario
 y=60;const bw=(W-2*M-6)/2,bh=31;
 const box=(x,t,lines)=>{d.setFillColor(...TI);d.roundedRect(x,y,bw,bh,2.5,2.5,'F');d.setFillColor(...AQ);d.rect(x,y+3,1.2,bh-6,'F');fs(9,'bold');tc(T);d.text(t,x+6,y+7);
  lines.forEach((l,i)=>{fs(i===0?11:9.5,i===0?'bold':'normal');tc(i===0?INK:[60,78,84]);d.text(d.splitTextToSize(String(l),bw-10)[0],x+6,y+13.5+i*5.2)})};
 box(M,'CLIENTE',[q.cliente.nombre,q.cliente.tel?'Tel. '+q.cliente.tel:'',q.cliente.correo||''].filter((v,i)=>i===0||v));
 box(M+bw+6,'ACUARIO ARMADO Y PEGADO',[nf(q.L,1)+' × '+nf(q.A,1)+' × '+nf(q.P,1)+' cm','Largo × alto × profundidad','Vidrio templado de '+q.e+' mm · '+q.n+(+q.n===1?' unidad':' unidades')+(q.mu?.on?' · con mueble':'')]);
 // tabla de piezas
 y=99;fs(10.5,'bold');tc(T);d.text('Piezas de vidrio',M,y);
 const head=['Pieza','Cant.','Largo (cm)','Alto (cm)','Espesor','Área (m2)'];if(det)head.push('Valor');
 d.autoTable({startY:y+3,head:[head],body:q.piezas.map((r,i)=>{const a=[r.d,r.c,nf(r.l,1),nf(r.a,1),r.e+' mm',nf(c.rows[i].m2,3)];if(det)a.push($f(c.rows[i].v));return a}),
  theme:'plain',headStyles:{fillColor:T,textColor:255,fontStyle:'bold',fontSize:9},bodyStyles:{textColor:INK},alternateRowStyles:{fillColor:TI},styles:{fontSize:9.5,cellPadding:{top:2.4,bottom:2.4,left:3,right:3}},
  columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},5:{halign:'right'},6:{halign:'right'}},margin:{left:M,right:M,bottom:24}});
 y=d.lastAutoTable.finalY+9;
 const pg=need=>{if(y+need>H-26){d.addPage();y=22}};
 // mueble
 if(q.mu?.on){const m=q.mu,dt=String(m.det||'').trim(),t='Mueble en madera (melamina)'+(m.color?', color '+m.color:'')+(+m.alto?', de '+nf(m.alto,0)+' cm de alto':'')+', hecho a la medida del acuario ('+nf(q.L,1)+' × '+nf(q.P,1)+' cm).'+(dt?' '+dt.charAt(0).toUpperCase()+dt.slice(1)+(/[.!]$/.test(dt)?'':'.'):'');
  const s=(fs(9.5),d.splitTextToSize(t,W-2*M-10));pg(14+s.length*4.6);d.setFillColor(...TI);d.roundedRect(M,y-5,W-2*M,9+s.length*4.6+3,2.5,2.5,'F');fs(10,'bold');tc(T);d.text('Mueble en madera',M+5,y+1);fs(9.5);tc(INK);d.text(s,M+5,y+6.5);y+=12+s.length*4.6}
 // incluye + total
 const inc=['Vidrio templado de '+q.e+' mm con corte brillante','Armado y pegado con silicona para acuario'];
 if(+q.ref)inc.push('Refuerzos');if(q.piezas.some(r=>/tapa/i.test(r.d)))inc.push('Tapa de vidrio');if(q.mu?.on)inc.push('Mueble en madera a la medida');if(q.traOn!==false&&+q.tra)inc.push('Transporte');
 if(det){const rows=[['Acuario',null],...filasAc(c,true),['Costo del acuario',c.costoAc],['Ganancia acuario '+nf(q.gan,1)+'%',c.ganAc],['Precio del acuario',q.mu?.on?c.precioAc:c.total],...(q.mu?.on?[['Mueble en madera',null],...c.mu.L.filter(r=>r[1]),['Costo del mueble',c.mu.t],['Ganancia mueble '+nf(q.mu.gan,1)+'%',c.mu.gan],['Precio del mueble',c.mu.venta]]:[])];
  pg(10);fs(10.5,'bold');tc(T);d.text('Desglose interno de costos',M,y);y+=6;
  for(const[a,v]of rows){pg(6);fs(9.5,v==null?'bold':'normal');tc(INK);d.text(a,M+4,y);if(v!=null)d.text($f(v),W-M,y,{align:'right'});d.setDrawColor(...LN);d.setLineWidth(.2);d.line(M,y+1.8,W-M,y+1.8);y+=5.6}y+=4}
 pg(8+inc.length*5.5);const y0=y;fs(10.5,'bold');tc(T);d.text('El valor incluye',M,y);fs(9.5);tc(INK);
 inc.forEach((t,i)=>{d.setFillColor(...AQ);d.circle(M+1.3,y+5.2+i*5.4,.9,'F');d.text(t,M+4.5,y+6.2+i*5.4)});
 d.setFillColor(...T);d.roundedRect(W-M-78,y0-4,78,22,2.5,2.5,'F');tc([180,228,234]);fs(9);d.text('VALOR TOTAL',W-M-72,y0+2.5);tc(255);fs(18,'bold');d.text($f(c.total),W-M-6,y0+12.5,{align:'right'});
 y=Math.max(y+8+inc.length*5.4,y0+24)+4;
 // observaciones y condiciones
 const para=(t,txt)=>{const s=(fs(9.5),d.splitTextToSize(String(txt),W-2*M));pg(8+s.length*4.6);fs(10,'bold');tc(T);d.text(t,M,y);fs(9.5);tc(INK);d.text(s,M,y+5.5);y+=9+s.length*4.6};
 if(q.obs)para('Observaciones',q.obs);
 para('Condiciones',(q.traOn===false?'No incluye transporte: el cliente recoge el acuario. ':'')+(b.cond?b.cond.trim().replace(/\.?$/,'. '):'')+'Cotización válida por '+(q.val||15)+' días, hasta el '+until+'.');
 // firma
 pg(26);y+=12;d.setDrawColor(...MU);d.setLineWidth(.3);d.line(M,y,M+70,y);fs(10,'bold');tc(INK);d.text(b.resp||'Acuamaro',M,y+5);fs(9);tc(MU);d.text('Acuamaro Peces y Acuarios',M,y+10);
 // pie en cada página
 const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setDrawColor(...AQ);d.setLineWidth(.5);d.line(M,H-16,W-M,H-16);fs(8);tc(MU);
  d.text(['Acuamaro Peces y Acuarios',b.tel&&'Tel. '+b.tel,b.correo,b.redes].filter(Boolean).join('  ·  '),M,H-11);d.text('Página '+i+' de '+n,W-M,H-11,{align:'right'})}
 const name=clean(q.numero+' '+q.cliente.nombre+' '+q.fecha)+'.pdf';
 const dl=DL;
 if(!dl){toast('La descarga no está disponible en esta vista. Abre la app en claude.ai.');return}
 try{await dl.save({filename:name,data:d.output('blob')});toast('PDF listo: '+name)}catch(e){if(e&&e.code!=='declined')toast(e&&e.code==='host_unavailable'?'Esta app no puede guardar archivos aquí: ábrela en el navegador.':'No se pudo descargar el PDF.')}}

/* ---------- bitácora ---------- */
function drawLog(){const s=$('#q').value.toLowerCase().trim(),fe=$('#fe').value;
 $('#logHint').textContent=mode==='cloud'?'La bitácora se guarda en el servidor de Acuamaro y la ve todo el equipo. Descarga una copia de seguridad de vez en cuando.':'Las cotizaciones se guardan en este dispositivo. Haz una copia de seguridad de vez en cuando y restáurala para pasar tus datos al celular o a otro computador.';$('#rs').closest('label').hidden=mode==='cloud'&&!isAdmin();
 const L=[...cots].sort((a,b)=>(b.creado||'').localeCompare(a.creado||'')).filter(c=>(!fe||c.estado===fe)&&(!s||[c.numero,c.cliente?.nombre,c.cliente?.tel,c.cliente?.correo].join(' ').toLowerCase().includes(s)));
 const sum=f=>cots.filter(f).reduce((a,c)=>a+(+c.total||0),0),ap=cots.filter(c=>c.estado==='Aprobada');
 $('#figs').innerHTML=`<div class="fg"><b class="num">${cots.length}</b><span>cotizaciones guardadas</span></div><div class="fg"><b class="num">${$f(sum(()=>true))}</b><span>valor total cotizado</span></div><div class="fg"><b class="num">${ap.length}</b><span>aprobadas · ${$f(sum(c=>c.estado==='Aprobada'))}</span></div><div class="fg"><b class="num">${cots.length?Math.round(ap.length/cots.length*100):0}%</b><span>tasa de aprobación</span></div>`;
 $('#lt').innerHTML=L.map(c=>`<tr><td><button class="lnk" type="button" data-open="${esc(c.id)}" style="font-weight:700">${esc(c.numero)}</button>${+c._ed||+c.rev?`<span class="ed">✎ ${+c._ed||+c.rev}</span>`:''}${c._edit&&yo&&c._edit!==yo.email?`<span class="ed" style="color:var(--coral)">🔒 ${esc(nomDe(c._edit))} editando</span>`:''}<div class="acc" style="margin-top:6px"><button class="bs" type="button" data-open="${esc(c.id)}">Abrir / editar</button><button class="bs" type="button" data-pdf="${esc(c.id)}">PDF</button></div></td><td class="num">${esc((c.fecha||'').split('-').reverse().join('/'))}</td><td>${esc(c.cliente?.nombre)}${mode==='cloud'&&c._por?`<br><span style="color:var(--mut);font-size:13px">por ${esc(nomDe(c._por))}</span>`:''}</td><td>${esc(c.cliente?.tel)}<br><span style="color:var(--mut);font-size:13px">${esc(c.cliente?.correo)}</span></td><td class="num">${esc(nf(c.L,1)+'×'+nf(c.A,1)+'×'+nf(c.P,1))} · ${esc(c.e)} mm${c.mu?.on?' + mueble':''}</td><td class="r num">${esc($f(c.total))}</td><td><select class="pill" data-est="${esc(c.id)}">${['Pendiente','Aprobada','Rechazada'].map(e=>`<option${e===c.estado?' selected':''}>${e}</option>`).join('')}</select></td><td>${isAdmin()?`<button class="x" data-rm="${esc(c.id)}" aria-label="Eliminar">×</button>`:''}</td></tr>`).join('')||`<tr><td colspan="8" class="empty">${cots.length?'Nada coincide con la búsqueda.':'Aún no hay cotizaciones. Guarda la primera desde «Cotizar».'}</td></tr>`}
$('#q').oninput=drawLog;$('#fe').onchange=drawLog;
$('#lt').addEventListener('click',ev=>{const pd=ev.target.closest('[data-pdf]'),o=ev.target.closest('[data-open]')||pd,r=ev.target.closest('[data-rm]');
 if(o){const c=cots.find(x=>x.id===(o.dataset.open||o.dataset.pdf));if(c){const go=async()=>{if(q.id&&q.id!==c.id&&!q._ro)soltar(q.id);q=normQ(clone(c));q._d=false;q._base=c._act;q._ro=null;await tomar();full();show('cot');scrollTo(0,0);if(pd)setTimeout(()=>pdf(),300)};if(!q._d||q.id===c.id){go();return}$('#dlgT').textContent='La cotización abierta tiene cambios sin guardar. ¿Abrir '+c.numero+' de todas formas?';$('#dlgY').textContent='Abrir';$('#dlg').hidden=false;$('#dlgY').onclick=()=>{$('#dlg').hidden=true;$('#dlgY').textContent='Eliminar';go()}}}
 if(r){const c=cots.find(x=>x.id===r.dataset.rm);$('#dlgT').textContent='¿Eliminar la cotización '+(c?.numero||'')+' de '+(c?.cliente?.nombre||'')+'? No se puede deshacer.';$('#dlg').hidden=false;$('#dlgY').onclick=async()=>{$('#dlg').hidden=true;try{if(mode==='cloud'){await Nube.eliminar(c.id)}else{cots=cots.filter(x=>x.id!==c.id);LS.set('acuamaro.cots',cots);drawLog()}if(q.id===c.id){q.id=null;dirty()}toast('Cotización eliminada')}catch(e){toast('No se pudo eliminar')}}}});
$('#dlgN').onclick=()=>$('#dlg').hidden=true;
$('#lt').addEventListener('change',async ev=>{const s=ev.target.closest('[data-est]');if(!s)return;const c=cots.find(x=>x.id===s.dataset.est);if(!c)return;
 try{if(mode==='cloud'){await Nube.estado(c,s.value)}else{c.estado=s.value;LS.set('acuamaro.cots',cots);drawLog()}if(q.id===c.id){q.estado=s.value;bind();verSeg()}toast('Estado actualizado')}catch(e){drawLog();toast(e&&e.status===409?e.message:'No se pudo actualizar')}});
$('#csv').onclick=async()=>{const h=['Numero','Fecha','Cliente','Telefono','Correo','Largo cm','Alto cm','Prof cm','Espesor mm','Cantidad','Mueble','Area m2','Costo','Total','Estado'];
 const cell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v)&&isNaN(+v))v="'"+v;return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const t='﻿'+[h,...cots.map(c=>[c.numero,c.fecha,c.cliente?.nombre,c.cliente?.tel,c.cliente?.correo,c.L,c.A,c.P,c.e,c.n,c.mu?.on?'Si':'No',(+c.area||0).toFixed(3),Math.round(c.costo||0),Math.round(c.total||0),c.estado])].map(r=>r.map(cell).join(';')).join('\n');
 const dl=DL;if(!dl){toast('La descarga no está disponible en esta vista.');return}
 try{await dl.save({filename:'Bitacora Acuamaro '+today()+'.csv',data:t})}catch(e){if(e&&e.code!=='declined')toast('No se pudo descargar')}};

$('#bk').onclick=async()=>{const o={app:'acuamaro-cotizador',version:1,fecha:new Date().toISOString(),cfg,cots};
 try{await DL.save({filename:'Copia Acuamaro '+today()+'.json',data:JSON.stringify(o)});toast('Copia de seguridad lista')}catch(e){if(e&&e.code!=='declined')toast('No se pudo crear la copia')}};
// Acepta la copia de la app o la exportación de la tabla "cotizaciones" de Supabase (JSON).
function copiaDe(j){if(j&&j.app==='acuamaro-cotizador'&&Array.isArray(j.cots))return j;
 if(Array.isArray(j)&&j.length===1&&j[0]&&typeof j[0]==='object'&&!('id' in j[0])){const v=Object.values(j[0])[0];if(v)j=typeof v==='string'?JSON.parse(v):v}
 if(!Array.isArray(j))return null;
 const cs=j.map(r=>{if(r&&typeof r.data==='string'){try{r.data=JSON.parse(r.data)}catch(e){}}return r&&r.data&&typeof r.data==='object'?Object.assign({},r.data,{id:r.id,numero:r.numero,estado:r.estado,creado:r.data.creado||r.creado,_por:r.creado_por}):r}).filter(c=>c&&typeof c.id==='string');
 return cs.length?{app:'acuamaro-cotizador',cots:cs}:null}
$('#rs').onchange=ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;const r=new FileReader();r.onload=async()=>{try{const o=copiaDe(JSON.parse(r.result));if(!o)throw 0;
 if(mode==='cloud'){if(!isAdmin()){toast('Solo el administrador puede restaurar copias');return}const n=await Nube.subir(o.cots);if(o.cfg&&typeof o.cfg==='object'){cfg=Object.assign(clone(DEF),normCfg({...o.cfg}));await Nube.cfg(cfg);prevCfg=clone(cfg);showLogo()}toast('Copia restaurada: '+n+' cotizaciones');return}
 let n=0;for(const c of o.cots){if(!c||typeof c.id!=='string')continue;const i=cots.findIndex(x=>x.id===c.id);if(i<0){cots.push(c);n++}else if((c.actualizado||'')>(cots[i].actualizado||'')){cots[i]=c;n++}}
 if(o.cfg&&typeof o.cfg==='object'){cfg=Object.assign(clone(DEF),normCfg({...o.cfg}));LS.set('acuamaro.cfg',cfg);prevCfg=clone(cfg);showLogo()}
 if(!LS.set('acuamaro.cots',cots))throw 1;drawLog();toast('Copia restaurada: '+n+' cotizaciones nuevas o actualizadas')}catch(e){toast(e===1?'No hay espacio para guardar la copia':e===0||e instanceof SyntaxError?'Ese archivo no es una copia de Acuamaro':'No se pudo restaurar la copia. Revisa tu conexión.')}};r.readAsText(f)};

/* ---------- configuración ---------- */
const DF=[['corte','Corte brillante ($/m lineal)'],['iva','IVA vidrio (%)'],['silN','Siliconas por acuario (cantidad)'],['silP','Precio por silicona ($)'],['tra','Transporte ($)'],['ref','Refuerzos ($)'],['arm','Armado y pegado ($)'],['val','Validez (días)']];
const MF=[['lamP','Precio por lámina de melamina ($)'],['canP','Precio madecanto por metro ($)'],['bisP','Precio por bisagra ($)'],['tor','Tornillos por mueble ($)'],['tra','Transporte de madera ($)']];
const BZ=[['nit','NIT'],['tel','Teléfono / WhatsApp'],['correo','Correo'],['dir','Dirección / ciudad'],['redes','Instagram o página web'],['resp','Nombre de quien firma la cotización'],['cond','Condiciones (pago, entrega, garantía)']];
function drawCfg(){$('#pr').innerHTML=cfg.precios.map((x,i)=>`<tr><td><input type="number" inputmode="decimal" data-pe="${i}" value="${esc(x.e)}"></td><td><input type="number" inputmode="numeric" step="1000" data-pp="${i}" value="${esc(x.p)}"></td><td><button class="x" data-pd="${i}" aria-label="Quitar espesor">×</button></td></tr>`).join('');
 $('#defs').innerHTML=DF.map(([k,l])=>`<label>${l}<input type="number" data-df="${k}" value="${esc(cfg[k])}"></label>`).join('');
 const C=cfg.comp=cfg.comp||clone(DEF.comp);$('#defs').insertAdjacentHTML('beforeend',Object.keys(C).map(k=>`<label>Ganancia acuario ${esc(k.toLowerCase())} (%)<input type="number" data-cp="${esc(k)}" value="${esc(C[k])}"></label>`).join(''));
 cfg.mu=Object.assign({},DEF.mu,cfg.mu||{});$('#muDefs').innerHTML=MF.map(([k,l])=>`<label>${l}<input type="number" data-mf="${k}" value="${esc(cfg.mu[k])}"></label>`).join('');
 cfg.muComp=Object.assign({},DEF.muComp,cfg.muComp||{});cfg.muMo=Object.assign({},DEF.muMo,cfg.muMo||{});
 $('#muEx').innerHTML=Object.keys(cfg.muComp).map(k=>`<tr><td>${esc(k)}</td><td><input type="number" inputmode="decimal" data-mm="${esc(k)}" value="${esc(cfg.muMo[k])}" aria-label="Mano de obra ${esc(k)}" style="text-align:right"></td><td><input type="number" inputmode="decimal" data-mc="${esc(k)}" value="${esc(cfg.muComp[k])}" aria-label="Ganancia ${esc(k)}" style="text-align:right"></td></tr>`).join('');
 $('#biz').innerHTML=BZ.map(([k,l])=>`<label>${l}<input data-bz="${k}" value="${esc(cfg.biz?.[k])}"></label>`).join('');
 const ro=!isAdmin();for(const el of $$('#v-cfg input,#v-cfg button,#v-cfg select'))if(!el.closest('#cCuenta,#cEquipo'))el.disabled=ro;
 $('#soloAdm').hidden=!ro;$('#cCuenta').hidden=mode!=='cloud';$('#cEquipo').hidden=mode!=='cloud'||ro;if(mode==='cloud'){$('#cuentaTxt').textContent=(yo?.nombre?yo.nombre+' · ':'')+(yo?.email||'')+' · '+(rol==='admin'?'Administrador':'Colaborador');if(!ro)Nube.equipo().catch(()=>{})}}
$('#v-cfg').addEventListener('input',ev=>{const t=ev.target,d=t.dataset;if(t.type==='number'&&t.value!==''&&+t.value<0)t.value=0;if(!isAdmin()||t.closest('#cCuenta,#cEquipo'))return;
 if(d.pe!=null)cfg.precios[+d.pe].e=+t.value;if(d.pp!=null)cfg.precios[+d.pp].p=+t.value;if(d.df)cfg[d.df]=+t.value;if(d.mf){cfg.mu=Object.assign({},DEF.mu,cfg.mu||{});cfg.mu[d.mf]=+t.value}if(d.cp){cfg.comp[d.cp]=+t.value;cfg.gan=cfg.comp.Sencillo}if(d.mc){cfg.muComp=Object.assign({},DEF.muComp,cfg.muComp||{});cfg.muComp[d.mc]=+t.value}if(d.mm){cfg.muMo=Object.assign({},DEF.muMo,cfg.muMo||{});cfg.muMo[d.mm]=+t.value}if(d.bz){cfg.biz=cfg.biz||{};cfg.biz[d.bz]=t.value}$('#cfgMsg').textContent='Guardando…';clearTimeout(saveCfg.t);saveCfg.t=setTimeout(()=>saveCfg(false),700)});
$('#pr').addEventListener('click',ev=>{const b=ev.target.closest('[data-pd]');if(b){cfg.precios.splice(+b.dataset.pd,1);drawCfg();saveCfg(false)}});
$('#addE').onclick=()=>{cfg.precios.push({e:12,p:0});drawCfg()};
/* aplica precios y ganancias a la cotización abierta; una cotización nueva toma también los demás valores */
function applyCfg(){const C=cfg.comp||DEF.comp;q.precios=clone(cfg.precios.filter(x=>x.e>0));
 if(C[q.comp]!=null)q.gan=C[q.comp];
 const MC=cfg.muComp||DEF.muComp,MM=cfg.muMo||DEF.muMo;if(q.mu&&MC[q.mu.exig]!=null){q.mu.gan=MC[q.mu.exig];if(q.mu.moPct!==''&&MM[q.mu.exig]!=null)q.mu.moPct=MM[q.mu.exig]}
 if(!q.id)for(const k of ['corte','iva','tra','ref','arm','val','silN','silP'])if(prevCfg&&+q[k]===+prevCfg[k])q[k]=cfg[k];
 if(!q.id&&q.mu&&prevCfg){const P=Object.assign({},DEF.mu,prevCfg.mu||{}),N=Object.assign({},DEF.mu,cfg.mu||{});for(const k in N)if(+q.mu[k]===+P[k])q.mu[k]=N[k]}
 prevCfg=clone(cfg);
 if(q.id)q._d=true;full()}
let cfgBusy=false,prevCfg=null;
async function saveCfg(msg){clearTimeout(saveCfg.t);saveCfg.t=0;applyCfg();
 if(!mode)return;if(cfgBusy){saveCfg.t=setTimeout(()=>saveCfg(msg),400);return}cfgBusy=true;
 const o=clone(cfg);o.precios=o.precios.filter(x=>x.e>0).sort((a,b)=>a.e-b.e);
 try{if(mode==='cloud'){if(!isAdmin())return;await Nube.cfg(o)}else LS.set('acuamaro.cfg',o);
  $('#cfgMsg').textContent='Guardado. Ya se aplicó a la cotización abierta'+(q.id?' (guárdala de nuevo para actualizarla en la bitácora).':'.');if(msg)toast('Precios y datos guardados')}
 catch(e){$('#cfgMsg').textContent='No se pudo guardar.';toast('No se pudieron guardar los precios')}finally{cfgBusy=false}}
$('#saveCfg').onclick=()=>{cfg.precios=cfg.precios.filter(x=>x.e>0).sort((a,b)=>a.e-b.e);drawCfg();saveCfg(true)};

function show(v){if(saveCfg.t)saveCfg(false);if(mode==='cloud'&&yo&&v==='log')Nube.cargar().catch(()=>{});for(const b of $$('.tabs button'))b.setAttribute('aria-selected',b.dataset.v===v);for(const m of ['cot','log','cfg'])$('#v-'+m).hidden=m!==v;if(v==='log')drawLog();if(v==='cfg')drawCfg()}
$$('.tabs button').forEach(b=>b.onclick=()=>show(b.dataset.v));

/* ---------- arranque ---------- */
q=blank();gen();full();prevCfg=clone(cfg);showLogo();
/* ---------- nube compartida (API propia en este mismo sitio) ---------- */
let yo=null,rol='admin',equipo=[];
function isAdmin(){return mode!=='cloud'||rol==='admin'}
const nomDe=m=>{const e=equipo.find(x=>x.email===m);return e&&e.nombre?e.nombre:String(m||'').split('@')[0]};
const limpia=o=>{const x=clone(o);for(const k of ['_por','_mod','_d','_ed','_act','_edit','_base','_ro'])delete x[k];return x};
const fila=r=>Object.assign({},r.data||{},{id:r.id,numero:r.numero,estado:r.estado,creado:(r.data&&r.data.creado)||r.creado,_por:r.creado_por,_mod:r.actualizado_por,_ed:r.ediciones||0,_act:r.actualizado,_edit:r.editando||null});
const okMail=m=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m);
const Tok={get:()=>{try{return localStorage.getItem('acuamaro.sesion')||''}catch(e){return ''}},set:t=>{try{t?localStorage.setItem('acuamaro.sesion',t):localStorage.removeItem('acuamaro.sesion')}catch(e){}}};
async function api(accion,datos){
 let r;try{r=await fetch('api/index.php',{method:'POST',headers:{'Content-Type':'application/json','X-Sesion':Tok.get()},body:JSON.stringify(Object.assign({accion},datos||{})),cache:'no-store'})}
 catch(e){const x=new Error('Sin conexión a internet.');x.red=true;throw x}
 let j=null;try{j=await r.json()}catch(e){}
 if(!j){const x=new Error(r.ok?'Respuesta inválida del servidor.':'El servidor no respondió ('+r.status+').');x.red=!r.ok&&r.status>=500;x.status=r.status;throw x}
 if(!j.ok){const x=new Error(j.error||'Error');x.status=r.status;throw x}
 return j.data}
const Nube={
 async cargar(){const d=await api('cot_listar');cots=d.map(fila);LS.set('acuamaro.cache',cots);drawLog();$('#st').textContent='En línea · '+(rol==='admin'?'Administrador':'Colaborador')},
 async leerCfg(){const d=await api('cfg_leer');return d&&Object.keys(d).length?Object.assign(clone(DEF),normCfg({...d})):null},
 async numero(){return api('numero')},
 async guardar(o,motivo,cambios){const prev=cots.find(c=>c.id===o.id);
  const r=await api('cot_guardar',{base:q._base||'',motivo:motivo||'',cambios:cambios||'',cot:{id:o.id,numero:o.numero,cliente:o.cliente?.nombre||'',total:Math.round(o.total||0),estado:o.estado||'Pendiente',data:limpia(o),creado:o.creado||new Date().toISOString()}});
  if(q.id===o.id)q._base=r&&r.actualizado||'';const f=Object.assign(limpia(o),{_por:prev?prev._por:yo.email,_mod:yo.email,_ed:(prev?._ed||0)+(motivo?1:0),_act:r&&r.actualizado,_edit:yo.email});const i=cots.findIndex(c=>c.id===o.id);i<0?cots.push(f):cots[i]=f;drawLog()},
 async estado(c,v){const d=limpia(Object.assign({},c,{estado:v}));const r=await api('cot_estado',{id:c.id,estado:v,data:d});c.estado=v;c._act=r&&r.actualizado;if(q.id===c.id)q._base=c._act;drawLog()},
 async eliminar(id){await api('cot_eliminar',{id});cots=cots.filter(x=>x.id!==id);drawLog()},
 async cfg(o){await api('cfg_guardar',{data:o})},
 async subir(lista,sinReemplazar){const filas=[];for(const c of lista){if(!c||typeof c.id!=='string')continue;
   filas.push({id:c.id,numero:String(c.numero||'COT-'+Date.now()),cliente:c.cliente?.nombre||'',total:Math.round(+c.total||0),estado:c.estado,data:limpia(c),creado:c.creado||new Date().toISOString(),creado_por:c._por||''})}
  let n=0;for(let i=0;i<filas.length;i+=200)n+=await api('subir',{lista:filas.slice(i,i+200),sin_reemplazar:!!sinReemplazar});
  await Nube.cargar();return n},
 async equipo(){equipo=await api('equipo_listar');if(rol!=='admin')return;
  $('#eq').innerHTML=equipo.map(m=>`<tr><td>${esc(m.nombre||'—')}</td><td>${esc(m.email)}</td><td>${m.rol==='admin'?'Administrador':'Colaborador'}</td><td>${m.email===yo.email?'<span class="hint">Tú</span>':`<button class="x" data-eqpw="${esc(m.email)}" aria-label="Nueva contraseña" title="Nueva contraseña">🔑</button> <button class="x" data-eqrm="${esc(m.email)}" aria-label="Quitar acceso" title="Quitar acceso">×</button>`}</td></tr>`).join('');}
};
function lgModo(m){const L={entrar:['Entra con tu correo y contraseña.','Entrar'],admin:['Crea la cuenta del administrador. Solo se hace una vez.','Crear cuenta de administrador']}[m];
 lgModo.m=m;$('#lgSub').textContent=L[0];$('#lgBtn').textContent=L[1];$('#lgErr').textContent='';
 $('#lgNomL').hidden=m!=='admin';$('#lgMailL').hidden=false;$('#lgPassL').hidden=false;$('#lgPass2L').hidden=m!=='admin';
 $('#lgPass').autocomplete=m==='entrar'?'current-password':'new-password';$('#lgOlv').hidden=m!=='entrar';$('#lgVol').hidden=m==='entrar';$('#lgAdm').hidden=true;
 if(m==='entrar')api('hay_admin').then(r=>{if(lgModo.m==='entrar')$('#lgAdm').hidden=r!==false}).catch(e=>{if(lgModo.m==='entrar')$('#lgErr').textContent=msgErr(e)})}
const msgErr=e=>String(e&&e.message||e||'Error');
$('#lgF').addEventListener('submit',async ev=>{ev.preventDefault();const m=lgModo.m,mail=$('#lgMail').value.trim().toLowerCase(),p1=$('#lgPass').value,p2=$('#lgPass2').value,E=$('#lgErr');E.textContent='';
 if(!okMail(mail)){E.textContent='Escribe un correo válido.';return}
 if(m==='entrar'&&!p1){E.textContent='Escribe tu contraseña.';return}
 if(m==='admin'&&(p1.length<8||p1!==p2)){E.textContent=p1.length<8?'La contraseña debe tener mínimo 8 caracteres.':'Las contraseñas no coinciden.';return}
 $('#lgBtn').disabled=true;try{
  const r=m==='admin'?await api('crear_admin',{email:mail,pass:p1,nombre:$('#lgNom').value.trim()}):await api('entrar',{email:mail,pass:p1});
  Tok.set(r.token);$('#lgPass').value=$('#lgPass2').value='';await iniciarSesion()
 }catch(e){E.textContent=msgErr(e)}finally{$('#lgBtn').disabled=false}});
$('#lgOlv').onclick=()=>{$('#lgErr').textContent='Pídele al administrador que te asigne una contraseña nueva (Ajustes → Equipo → 🔑).'};
$('#lgAdm').onclick=()=>lgModo('admin');$('#lgVol').onclick=()=>lgModo('entrar');
async function salir(){if(q.id&&!q._ro)soltar(q.id);try{await api('salir')}catch(e){}Tok.set('');LS.set('acuamaro.cache',[]);location.reload()}
$('#salir').onclick=salir;$('#salir2').onclick=salir;
$('#cambPass').onclick=async()=>{const a=$('#nPass').value,b=$('#nPass2').value;if(a.length<8||a!==b){toast(a.length<8?'Mínimo 8 caracteres':'Las contraseñas no coinciden');return}try{await api('cambiar_pass',{pass:a});$('#nPass').value=$('#nPass2').value='';toast('Contraseña cambiada')}catch(e){toast(msgErr(e))}};
const genPass=()=>{const c='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint32Array(10));return [...r].map(x=>c[x%c.length]).join('')};
$('#eqGen').onclick=()=>{$('#eqPass').value=genPass()};
$('#eqAdd').onclick=async()=>{const nom=$('#eqNom').value.trim(),mail=$('#eqMail').value.trim().toLowerCase(),pw=$('#eqPass').value,M=$('#eqMsg');
 if(!okMail(mail)){M.textContent='Escribe un correo válido.';return}if(pw.length<8){M.textContent='La contraseña debe tener mínimo 8 caracteres.';return}
 if(equipo.some(m=>m.email===mail)){M.textContent='Esa persona ya tiene acceso.';return}
 $('#eqAdd').disabled=true;M.textContent='Creando cuenta…';
 try{await api('equipo_agregar',{email:mail,nombre:nom,pass:pw});await Nube.equipo();
  M.textContent='Cuenta creada. Entrégale: correo '+mail+' · contraseña '+pw;$('#eqNom').value=$('#eqMail').value=$('#eqPass').value=''}
 catch(e){M.textContent='No se pudo crear: '+msgErr(e)}finally{$('#eqAdd').disabled=false}};
$('#eq').addEventListener('click',ev=>{const pw=ev.target.closest('[data-eqpw]'),b=ev.target.closest('[data-eqrm]');if(!pw&&!b)return;
 const m=(pw||b).dataset[pw?'eqpw':'eqrm'];
 $('#dlgT').textContent=pw?'¿Asignar una contraseña nueva a '+m+'? La anterior deja de servir.':'¿Quitar el acceso de '+m+'? Ya no podrá entrar a la bitácora.';$('#dlgY').textContent=pw?'Asignar':'Quitar acceso';$('#dlg').hidden=false;
 $('#dlgY').onclick=async()=>{$('#dlg').hidden=true;$('#dlgY').textContent='Eliminar';
  try{if(pw){const n=genPass();await api('equipo_clave',{email:m,pass:n});$('#eqMsg').textContent='Contraseña nueva para '+m+': '+n+' (entrégasela).'}
   else{await api('equipo_quitar',{email:m});await Nube.equipo();toast('Acceso quitado')}}
  catch(e){toast(msgErr(e))}}});
let iniciando=false;
async function iniciarSesion(){if(iniciando)return;iniciando=true;try{
 if(!Tok.get()){$('#lg').hidden=false;lgModo('entrar');return}
 let mm=null;
 try{mm=await api('yo')}
 catch(e){if(e.status===401){Tok.set('');$('#lg').hidden=false;lgModo('entrar');return}
  cots=LS.get('acuamaro.cache',[]);$('#lg').hidden=true;$('#st').textContent='Sin conexión · solo lectura';drawLog();return}
 yo={email:mm.email,nombre:mm.nombre};rol=mm.rol;$('#lg').hidden=true;$('#salir').hidden=false;
 try{const c=await Nube.leerCfg();if(c)cfg=c;else if(rol==='admin'){const lc=LS.get('acuamaro.cfg',null);if(lc)cfg=Object.assign(clone(DEF),normCfg(lc));await Nube.cfg(cfg)}}catch(e){}
 prevCfg=clone(cfg);showLogo();if(!q.id&&!q._d){q=blank();gen()}full();
 await Nube.equipo().catch(()=>{});
 await Nube.cargar().catch(()=>{$('#st').textContent='Sin conexión'})}finally{iniciando=false}}
async function nube(){mode='cloud';$('#st').textContent='Conectando…';q=blank();gen();full();
 addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||!yo)return;try{const c=await Nube.leerCfg();if(c&&JSON.stringify(c)!==JSON.stringify(cfg)){cfg=c;applyCfg();showLogo()}await Nube.cargar()}catch(e){}});
 setInterval(()=>{if(yo&&document.visibilityState==='visible'&&!$('#v-log').hidden)Nube.cargar().catch(()=>{})},30000);
 await iniciarSesion()}
nube();

try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
/* instalación y funcionamiento sin conexión */
let instEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('#inst').hidden=false});
$('#inst').onclick=async()=>{if(!instEv)return;instEv.prompt();await instEv.userChoice.catch(()=>0);instEv=null;$('#inst').hidden=true};
addEventListener('appinstalled',()=>{$('#inst').hidden=true;toast('Acuamaro quedó instalada')});
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
