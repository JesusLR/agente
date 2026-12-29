import {escape as e,money,number,normalize} from './utils.js';

function comparison(f){
  const a=f.current,b=f.previous;
  const pct=n=>n==null?'Sin base':number(n)+'%';
  const rows=[
    ['Ventas','sales'],['Tickets','tickets',number],['Ticket promedio','averageTicket'],
    ['Ganancia bruta estimada','estimatedGrossProfit'],['Margen estimado','estimatedMarginPct',pct],
    ['Cobros directos','directReceipts'],['Abonos','installments'],['Otros ingresos','manualIncome'],
    ['Egresos','expenses'],['Flujo neto','netCash']
  ];
  return `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
    <h2 class="h5 mb-0">Ventas · ${pct(f.salesChangePct)}</h2>
    <small class="muted">Variación frente al periodo anterior</small></div>
    <p class="small">Actual · ${e(a.from)} a ${e(a.to)} (hoy parcial)<br>Anterior · ${e(b.from)} a ${e(b.to)}</p>
    <div class="table-responsive"><table class="table table-sm align-middle text-end"><thead><tr><th class="text-start">Indicador</th><th>Actual</th><th>Anterior</th></tr></thead>
    <tbody>${rows.map(([label,key,fmt=money])=>`<tr><td class="text-start">${label}</td>${[a,b].map(x=>`<td>${x[key]==null?'—':fmt(x[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="small muted">Costo actual por código. Se omite la ganancia cuando faltan costos. Partidas sin costo positivo · ${number(a.linesWithoutCost)} actuales y ${number(b.linesWithoutCost)} anteriores.</p>
    <div class="row g-3"><div class="col-sm-6"><strong>${money(f.stock90.capital)} sin rotación</strong>
    <div class="small">${number(f.stock90.products)} productos con código y más de 90 días sin venta. ${number(f.stock90.unknownCost)} sin costo conocido.</div></div>
    <div class="col-sm-6"><strong>${money(f.receivables.inactiveBalance)} en seguimiento</strong>
    <div class="small">${number(f.receivables.inactiveCount)} apartados inactivos. Saldo total por cobrar de ${money(f.receivables.balance)}.</div></div></div>`;
}

export function analysisPanel(snapshot,days,history,busy){
  const server=snapshot.source==='servidores', facts=snapshot.facts;
  const disabled=busy?'disabled':'';
  const option=(label,value,selected)=>`<button class="btn btn-sm ${selected?'btn-brand':'btn-outline-secondary'}" data-action="analysis" data-value="${value}" aria-pressed="${selected}" ${disabled}>${label}</button>`;
  const prompts=server?['¿Qué se puede concluir de la última medición?']:['¿Qué explica el cambio en ventas?','¿Dónde tengo capital detenido?','¿Qué diferencia hay entre ganancia y flujo de caja?'];
  const checks=facts.checks?.map(c=>`<p><strong>${e(c.service)}</strong> · ${c.online?'Disponible':'Sin conexión'} · ${number(c.ms)} ms · ${e(new Date(c.at).toLocaleString('es-MX'))}</p>`).join('');
  return `<section class="panel mb-3">
    <div class="d-flex gap-2 flex-wrap mb-3">${option('Joyería','joyeria',!server)}${option('Servidores','servidores',server)}
    <button class="btn btn-sm ms-auto" data-action="analysis" data-value="refresh" ${disabled}>Actualizar</button></div>
    ${server?'':`<div class="d-flex gap-2 flex-wrap mb-3">${[1,7,30,90].map(n=>option(n===1?'Hoy':n+' días',n,days===n)).join('')}</div>`}
    ${server?(checks||'<p>Sin mediciones recientes. Revisa el programador del servidor.</p>'):comparison(facts)}
    <small class="muted d-block mt-3">Consulta · ${e(new Date(snapshot.at).toLocaleString('es-MX'))}</small>
    </section>
    <section class="panel agent-panel">
    <div class="agent-header"><div><h2>Consulta al analista</h2><small>Respuestas por reglas con las cifras en pantalla. Pulsa Actualizar para obtener datos recientes.</small></div></div>
    <div class="chat-log" id="chat-log" aria-live="polite" style="min-height:0">
    ${history.map(m=>`<div class="chat-message ${m.role==='user'?'user':'assistant'}"><div class="bubble">${e(m.text).replace(/\n/g,'<br>')}</div></div>`).join('')}
    ${busy?'Analizando el resumen…':''}</div>
    <div class="suggestions">${prompts.map(s=>`<button class="suggestion" data-action="suggestion" data-value="${e(s)}" ${disabled}>${e(s)}</button>`).join('')}</div>
    <form id="chat-form" class="chat-form"><input class="form-control" id="chat-input" aria-label="Pregunta" placeholder="Pregunta sobre estas cifras…" maxlength="500" required ${disabled}><button class="btn btn-brand" type="submit" ${disabled}>Enviar</button></form></section>`;
}

export function answerLocal(snapshot,message){
  const f=snapshot.facts,q=normalize(message);
  if(snapshot.source==='servidores'){
    return {reply:f.checks.map(c=>c.service+' · '+(c.online?'Disponible':'Sin conexión')+' · '+number(c.ms)+' ms').join('\n')||'Sin mediciones recientes.'};
  }
  const a=f.current,b=f.previous;
  if(/capital|inventario|rotacion|stock/.test(q)){
    return {reply:`Hay ${money(f.stock90.capital)} en ${number(f.stock90.products)} productos con más de 90 días sin venta. Se excluyen del importe los ${number(f.stock90.unknownCost)} sin costo positivo.`};
  }
  if(/cobranza|apartado|pendiente|cartera/.test(q)){
    return {reply:`Saldo pendiente de ${money(f.receivables.balance)}. De ese total, ${money(f.receivables.inactiveBalance)} corresponde a apartados inactivos.`};
  }
  if(/flujo|efectivo|ganancia|ingreso|egreso|margen/.test(q)){
    const profit=a.estimatedGrossProfit==null?'Faltan costos para estimar la ganancia bruta.':'Ganancia bruta estimada de '+money(a.estimatedGrossProfit)+' a costo actual.';
    return {reply:`${profit} El flujo neto de ${money(a.netCash)} suma cobros directos (${money(a.directReceipts)}), abonos (${money(a.installments)}) y otros ingresos (${money(a.manualIncome)}), y resta egresos (${money(a.expenses)}).`};
  }
  if(/venta|vend|ticket|periodo/.test(q)){
    const change=f.salesChangePct==null?'Sin base para calcular un porcentaje.':'Variación de '+number(f.salesChangePct)+'%.';
    const average=x=>x.averageTicket==null?'sin datos':money(x.averageTicket);
    return {reply:`Del ${a.from} al ${a.to} se registraron ${money(a.sales)} frente a ${money(b.sales)} en el periodo anterior. ${change} Tickets de ${number(b.tickets)} a ${number(a.tickets)}. Ticket promedio de ${average(b)} a ${average(a)}. Hoy todavía está en curso.`};
  }
  return {reply:'Puedo revisar ventas, margen, flujo de caja, cobranza o inventario del resumen actual.'};
}
