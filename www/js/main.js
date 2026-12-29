import 'bootstrap/dist/css/bootstrap.min.css';
import {analysisPanel,answerLocal} from './analysis.js';
import '../css/app.css';
import {Client,readSettings,saveSettings,localApi,productionApi} from './api.js';
import {money,number,escape as e,shortDate,dateRange,csvString,normalize} from './utils.js';
import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';

const icons={
  logo:'<path d="M3 16c4-5 7-6 9-5-2-4-1-7 1-9 2 5 5 6 9 7l-6 3c-1 5-4 9-9 10l2-5z"/><path d="m16 12 4 3M8 16l-5 4"/>',
  home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  bot:'<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M2 12v4m20-4v4M8 15h.01M16 15h.01M9 18h6"/>',
  sales:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>',
  profit:'<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  box:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9M7 5l10 6"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-5a3 3 0 0 0 0 6h5M16 13h.01"/>',
  report:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h8"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3 0-1 4 2 2-1 3 1 4 4-1 2 2 4 1 1-3 3-1 3 0 1-4-2-2 1-3-1-4-4 1-2-2z"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>',
  alert:'<path d="M12 3 2 20h20zM12 9v4m0 3h.01"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2 6m2-13v7h-7"/>',
  send:'<path d="m3 3 19 9-19 9 4-9zM7 12h15"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  logout:'<path d="M10 3H4v18h6M9 12h13m-5-5 5 5-5 5"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>'
};
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.home}</svg>`;
const nav=[['dashboard','Inicio','home'],['agente','Agente','bot'],['ventas','Ventas','sales'],['ganancias','Ganancias','profit'],['inventario','Inventario','box'],['cobranza','Cobranza','wallet'],['reportes','Reportes','report'],['ajustes','Ajustes','settings']];
const app=document.querySelector('#app');
let settings=readSettings(), client=new Client(settings),user=null,page='dashboard',data=null,error='',loading=false,requestId=0;
let range=dateRange(7),period=7,inventoryFilter='all',inventoryDays=60,search='',debtFilter='all',reportType='ventas',reportData=null,chatHistory=[],chatBusy=false,drawer=false,reminderData=null,loginError='';
const pageNames=Object.fromEntries(nav.map(x=>[x[0],x[1]]));
const brand=()=>`<div class="brand"><div class="brand-mark">${icon('logo',29)}</div><div><strong>Colibrí<span>.</span></strong><small>ASSISTANT</small></div></div>`;
const btn=(label,action,i,klass='btn-outline-brand')=>`<button class="btn ${klass}" data-action="${action}">${i?icon(i,18):''}${e(label)}</button>`;
const badge=(label,kind='neutral')=>`<span class="status-badge ${kind}">${e(label)}</span>`;
const empty=label=>`<div class="empty">${icon('check',30)}<p>${e(label)}</p></div>`;
function toast(message){const region=document.querySelector('#toast-region');region.textContent=message;region.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>region.classList.remove('show'),4000);}
function loginView(){
  app.innerHTML=`<div class="login-wrap"><div class="login-aside"><div>${brand()}<div class="hero-copy"><span class="eyebrow light">TU NEGOCIO, EN TUS MANOS</span><h1>Más claridad.<br>Mejores decisiones.</h1><p>Consulta ventas, revisa tu inventario y mantente al día con tus clientes.</p></div></div><div class="login-note">${icon('shield')} Acceso privado a tu negocio</div></div>
  <main class="login-main"><div class="login-card"><div class="mobile-brand">${brand()}</div><span class="eyebrow">BIENVENIDO</span><h1>Inicia sesión</h1><p class="muted">Administra tu joyería desde cualquier lugar.</p>
  <div class="mode-switch" role="group" aria-label="Modo de conexión"><button type="button" data-action="mode-demo" class="${settings.mode==='demo'?'active':''}">Demostración</button><button type="button" data-action="mode-api" class="${settings.mode==='api'?'active':''}">Mi servidor</button></div>
  ${settings.mode==='api'?`<div class="d-flex gap-2 mb-3"><button type="button" class="btn btn-sm btn-outline-secondary" data-action="production">Joyería · Producción</button>${localApi?'<button type="button" class="btn btn-sm btn-outline-secondary" data-action="local">Laragon local</button>':''}</div>`:''}
  <form id="login-form">${settings.mode==='api'?'<label class="form-label" for="server-url">URL base de la API</label><input id="server-url" class="form-control mb-3" type="url" placeholder="https://joyeria-colibri.com.mx/api/colibri" value="'+e(settings.baseUrl)+'" required><label class="form-label" for="email">Correo electrónico</label><input class="form-control mb-3" id="email" type="email" autocomplete="username" required><label class="form-label" for="password">Contraseña</label><input class="form-control mb-3" id="password" type="password" autocomplete="current-password" required>':'<div class="demo-info">'+icon('check',21)+'<div><strong>Explora sin conectar tu negocio</strong><p>Usa registros ficticios. No requiere cuenta, internet ni claves de IA.</p></div></div>'}
  ${loginError?'<div class="alert alert-danger" role="alert">'+e(loginError)+'</div>':''}
  <button class="btn btn-brand w-100 mt-3" type="submit">${settings.mode==='demo'?'Entrar a la demostración':'Iniciar sesión'} ${icon('arrow',18)}</button></form>
  <p class="small muted mt-4">Las credenciales de tu servidor se usan únicamente para iniciar sesión. El token no se guarda al cerrar la aplicación.</p></div><footer>Colibrí Assistant · v0.1.0</footer></main></div>`;
}
function navButton([key,label,i]){return `<button class="nav-link ${page===key?'active':''}" data-page="${key}" ${page===key?'aria-current="page"':''}>${icon(i,21)}<span>${label}</span></button>`;}
function shell(){
  const mobile=nav.filter(x=>['dashboard','agente','ventas','inventario'].includes(x[0]));
  app.innerHTML=`<div class="shell"><aside class="sidebar">${brand()}<div class="workspace-label">MI NEGOCIO</div><nav aria-label="Menú principal">${nav.slice(0,7).map(navButton).join('')}</nav><div class="side-bottom"><nav aria-label="Cuenta">${navButton(nav[7])}</nav><div class="side-profile"><div class="avatar">${e(user.name[0].toUpperCase())}</div><div><strong>${e(user.name)}</strong><small>Administrador</small></div><button class="icon-btn ms-auto" aria-label="Cerrar sesión" data-action="logout">${icon('logout')}</button></div></div></aside>
  <div class="main-shell"><header class="topbar"><div class="topbar-left"><div class="mobile-brand">${brand()}</div><span class="desktop-crumb">Panel de administración <span>/</span> ${e(pageNames[page])}</span></div><div class="topbar-right">${badge(settings.mode==='demo'?'Modo demo':'Servidor conectado',settings.mode==='demo'?'gold':'green')}<button class="icon-btn" data-action="refresh" aria-label="Actualizar">${icon('refresh')}</button></div></header><main id="main" class="content" tabindex="-1"></main></div>
  <nav class="bottom-nav" aria-label="Navegación móvil">${mobile.map(navButton).join('')}<button class="nav-link ${!mobile.some(x=>x[0]===page)?'active':''}" data-action="drawer">${icon('more',21)}<span>Más</span></button></nav>
  ${drawer?`<div class="overlay" data-action="close-drawer"><section class="drawer" role="dialog" aria-modal="true" aria-label="Más opciones"><div class="drawer-head"><h2>Más opciones</h2><button class="icon-btn" data-action="close-drawer" aria-label="Cerrar">${icon('close')}</button></div>${nav.filter(x=>!mobile.includes(x)).map(navButton).join('')}<button class="nav-link" data-action="logout">${icon('logout')} Cerrar sesión</button></section></div>`:''}</div>`;
  renderContent();
}
const head=(title,sub,action='')=>`<div class="page-head"><div><h1>${e(title)}</h1><p>${e(sub)}</p></div>${action}</div>`;
const section=(title,body,action='')=>`<section class="panel"><div class="panel-head"><h2>${e(title)}</h2>${action}</div>${body}</section>`;
const jump=(label,p)=>`<button class="text-btn" data-page="${p}">${e(label)} ${icon('chevron',17)}</button>`;
function metric(label,value,i,detail,style=''){
  return `<article class="metric ${style}"><div class="metric-top"><span>${e(label)}</span><div class="metric-icon">${icon(i,20)}</div></div><strong>${e(value)}</strong><div class="metric-detail">${e(detail)}</div></article>`;
}
function chart(series){
  const step=Math.max(1,Math.ceil(series.length/14));const values=[];for(let i=0;i<series.length;i+=step){const chunk=series.slice(i,i+step);values.push({date:chunk[0].date,end:chunk.at(-1).date,total:chunk.reduce((a,x)=>a+x.total,0)});}const max=Math.max(1,...values.map(x=>x.total));
  return `<div class="chart" role="img" aria-label="Ventas por intervalo; cada barra suma los días indicados"><div class="chart-grid"><span>${money(max)}</span><span>${money(max/2)}</span><span>$0</span></div><div class="bars">${values.map(x=>`<div class="bar-col" title="${e(x.date)} a ${e(x.end)}: ${money(x.total)}"><div class="bar-track"><div class="bar" style="height:${Math.max(0,Math.min(100,x.total/max*100))}%"></div></div><span>${e(shortDate(x.date))}</span></div>`).join('')}</div></div>`;
}
function table(headers,rows){return rows.length?`<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr>${headers.map(h=>'<th scope="col">'+e(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:empty('No hay registros para mostrar.');}
function dashboardView(d){
  const monitor=Array.isArray(d.servers)?section('Servidores',d.servers.map(s=>
    `<div class="setting-row"><strong>${e(s.name)}</strong><span>${s.online?'Disponible':'Sin conexión'} · ${e(String(s.ms))} ms · ${e(new Date(s.at).toLocaleString('es-MX'))}</span></div>`
  ).join('')||'Sin mediciones recientes.'):'';
  if(d.unavailable)return head('Resumen','No se pudieron consultar los datos del negocio.')+monitor;
  const delta=d.previousWeekSales?((d.weekSales-d.previousWeekSales)/d.previousWeekSales*100).toFixed(1):null;
  return head('Hola, '+user.name.split(' ')[0]+' 👋',monitor?'Ventas registradas · Ganancia estimada a costo actual · Seguimiento por inactividad':'Este es el resumen de tu negocio.',`<button class="btn btn-brand" data-page="agente">${icon('bot',19)} Preguntar al agente</button>`)+monitor+
  `<div class="today-label"><span class="dot"></span> ${e(new Date().toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'}))}</div><div class="metrics-grid">${metric('Ventas de hoy',money(d.todaySales),'sales',number(d.todayCount)+' partidas de venta','primary')}${metric('Ganancia bruta',money(d.todayProfit),'profit','Ventas menos costo de mercancía')}${metric('Saldo pendiente',money(d.pendingBalance),'wallet',d.pendingCount+' apartados abiertos')}${metric('Stock bajo',number(d.lowStockCount),'box','Productos en nivel mínimo')}</div>
  <div class="dashboard-grid">${section('Comportamiento de ventas',`<div class="chart-summary"><div><small>Últimos 7 días</small><strong>${money(d.weekSales)}</strong></div>${delta!==null?badge((Number(delta)>=0?'+':'')+delta+'% vs. anterior',Number(delta)>=0?'green':'gold'):''}</div>${chart(d.series)}<div class="chart-caption">Ventas diarias · MXN</div>`,jump('Ver ventas','ventas'))}
  ${section('Requiere tu atención',`<div class="alert-list">${[['wallet','Cobranza vencida',d.overdueCount+' apartados necesitan seguimiento','cobranza','gold'],['box','Existencia mínima',d.lowStockCount+' productos con stock bajo','inventario','gold'],['clock','Sin movimiento',d.slowMovingCount+' productos sin venta en 60 días','inventario','neutral']].map(([i,t,desc,p,c])=>`<button class="alert-row" data-page="${p}"><div class="alert-icon ${c}">${icon(i,20)}</div><div><strong>${t}</strong><small>${e(desc)}</small></div>${icon('chevron',18)}</button>`).join('')}</div>`)}</div>
  <div class="dashboard-grid bottom-grid">${section('Ventas recientes',table(['Folio','Producto','Total'],d.recentSales.map(s=>[e(s.folio),e(s.product),'<strong>'+money(s.total)+'</strong>'])),jump('Ver todas','ventas'))}
  ${section('Más vendidos · 7 días',`<div class="rank-list">${d.bestSellers.map((p,i)=>`<div><span class="rank">${i+1}</span><div><strong>${e(p.name)}</strong><small>${number(p.quantity)} piezas</small></div><strong>${money(p.total)}</strong></div>`).join('')||empty('No hay ventas.')}</div>`)}</div>`;
}
function rangeControls(){return `<div class="filters"><div class="segmented" aria-label="Periodo">${[[1,'Hoy'],[7,'7 días'],[30,'30 días']].map(([n,l])=>`<button class="${period===n?'active':''}" data-action="period" data-value="${n}">${l}</button>`).join('')}</div><form id="range-form" class="range-form"><label>Desde<input class="form-control" type="date" name="from" value="${e(range.from)}" required></label><label>Hasta<input class="form-control" type="date" name="to" value="${e(range.to)}" required></label><button class="btn btn-outline-brand" type="submit">Aplicar</button></form></div>`;}
function salesView(d,profit=false){
  return head(profit?'Ganancias':'Ventas',profit?'Ganancia bruta estimada; no incluye gastos operativos.':'Consulta el desempeño y detalle de las ventas.',jump('Generar reporte','reportes'))+rangeControls()+
  `<div class="metrics-grid three">${metric(profit?'Ganancia bruta':'Ventas totales',money(profit?d.profit:d.total),profit?'profit':'sales','Periodo seleccionado','primary')}${metric(profit?'Costo de mercancía':'Partidas de venta',profit?money(d.cost):number(d.count),profit?'box':'report','Periodo seleccionado')}${metric(profit?'Margen bruto':'Ticket promedio por partida',profit?(d.total?((d.profit/d.total)*100).toFixed(1):'0')+'%':money(d.count?d.total/d.count:0),'profit',profit?'Ganancia / ventas':'Importe / partidas')}</div>`+
  section('Ventas por intervalo',chart(d.series)+'<div class="chart-caption">Importe acumulado por barra · MXN</div>')+section(profit?'Detalle de ganancias':'Detalle de ventas',table(profit?['Fecha','Folio','Venta','Costo','Ganancia bruta']:['Fecha','Folio','Producto','Piezas','Importe'],d.items.map(s=>profit?[e(s.date),e(s.folio),money(s.total),money(s.cost),money(s.total-s.cost)]:[e(s.date),e(s.folio),e(s.product),number(s.quantity),money(s.total)])));
}
function inventoryView(items){
  const filtered=items.filter(p=>(inventoryFilter==='all'||(inventoryFilter==='low'&&p.lowStock)||(inventoryFilter==='slow'&&p.slowMoving))&&normalize(p.name+' '+p.sku).includes(normalize(search)));
  return head('Inventario','Detecta existencias bajas y productos sin rotación.')+`<div class="metrics-grid three">${metric('Productos',number(items.length),'box','Registros disponibles','primary')}${metric('Stock bajo',number(items.filter(p=>p.lowStock).length),'alert','Existencia ≤ mínimo')}${metric('Sin movimiento',number(items.filter(p=>p.slowMoving).length),'clock',inventoryDays+' días sin ventas')}</div><div class="filters"><div class="segmented">${[['all','Todos'],['low','Stock bajo'],['slow','Sin movimiento']].map(([v,l])=>`<button class="${inventoryFilter===v?'active':''}" data-action="inventory-filter" data-value="${v}">${l}</button>`).join('')}</div><div class="d-flex gap-2 flex-wrap"><input class="form-control search-box" id="inventory-search" placeholder="Buscar producto o SKU" value="${e(search)}" aria-label="Buscar producto"><select class="form-select days-select" id="inventory-days" aria-label="Días sin movimiento">${[30,60,90].map(x=>`<option value="${x}" ${inventoryDays===x?'selected':''}>${x} días</option>`).join('')}</select></div></div>`+
  section('Productos',table(['Producto','Stock','Última venta','Estado'],filtered.map(p=>[`<strong>${e(p.name)}</strong><small class="cell-sub">${e(p.sku)} · ${e(p.category)}</small>`,`<strong>${number(p.stock)}</strong><small class="cell-sub">Mín. ${number(p.minStock)}</small>`,e(p.lastSale||'Sin ventas'),[p.lowStock?badge('Stock bajo','gold'):'',p.slowMoving?badge('Sin movimiento','neutral'):'',!p.lowStock&&!p.slowMoving?badge('Normal','green'):''].filter(Boolean).join(' ')])));
}
function collectionsView(items){
  const filtered=items.filter(x=>debtFilter==='all'||(debtFilter==='overdue'&&x.overdue)||(debtFilter==='pending'&&!x.overdue));
  return head('Cobranza','Revisa apartados con saldo y prepara recordatorios.')+`<div class="metrics-grid three">${metric('Saldo pendiente',money(items.reduce((a,x)=>a+x.balance,0)),'wallet','Total por cobrar','primary')}${metric('Vencidos',number(items.filter(x=>x.overdue).length),'alert','Requieren seguimiento')}${metric('Por vencer',number(items.filter(x=>!x.overdue).length),'clock','Apartados al corriente')}</div><div class="filters"><div class="segmented">${[['all','Todos'],['overdue','Vencidos'],['pending','Por vencer']].map(([v,l])=>`<button class="${debtFilter===v?'active':''}" data-action="debt-filter" data-value="${v}">${l}</button>`).join('')}</div></div>`+
  section('Apartados pendientes',table(['Cliente','Saldo','Vencimiento','Estado','Acción'],filtered.map(d=>[`<strong>${e(d.customer)}</strong><small class="cell-sub">${e(d.reference)}</small>`,money(d.balance),e(d.dueDate),badge(d.overdue?'Vencido':'Pendiente',d.overdue?'gold':'green'),`<button class="btn btn-sm btn-outline-brand" data-action="reminder" data-value="${e(d.id)}">Preparar</button>`])))+
  (reminderData?`<div class="overlay"><section class="drawer reminder-drawer" role="dialog" aria-modal="true" aria-label="Recordatorio"><div class="drawer-head"><h2>Recordatorio de cobranza</h2><button class="icon-btn" data-action="close-reminder" aria-label="Cerrar">${icon('close')}</button></div><p class="muted">Revisa o edita el texto antes de copiarlo. No se enviará por WhatsApp automáticamente.</p><textarea rows="6" class="form-control" id="reminder-text">${e(reminderData.message)}</textarea><div class="d-flex justify-content-end gap-2 mt-3">${btn('Cerrar','close-reminder',null)}${btn('Copiar mensaje','copy-reminder','copy','btn-brand')}</div></section></div>`:'');
}
const suggestions=['¿Cuánto vendí hoy?','¿Cuáles son mis ganancias de esta semana?','¿Qué productos tienen stock bajo?','¿Qué productos no se venden?','¿Quién tiene abonos pendientes?','Compara las ventas de la semana'];
let analysisSource='joyeria',analysisDays=30;
function agentView(){
 if(data?.facts)return head('Análisis','Revisa las cifras y pregunta sobre el periodo seleccionado.')+analysisPanel(data,analysisDays,chatHistory,chatBusy);
 if(settings.mode==='api')return head('Agente','El servidor todavía no ofrece análisis avanzado.')+
   '<div class="panel">Instala la actualización de Colibrí en el servidor para activar los indicadores avanzados.</div>'+legacyAgent();
 return legacyAgent();
}
function legacyAgent(){
 return head('Tu agente','Consulta información de tu negocio con una instrucción.')+
 `<section class="panel agent-panel"><div class="agent-header"><div class="agent-icon">${icon('bot',28)}</div><div><h2>Colibrí Assistant</h2><small>${settings.mode==='demo'?'Demostración · respuestas por reglas, sin IA':'Consultas básicas por reglas'}</small></div></div><div class="chat-log" id="chat-log" aria-live="polite"><div class="chat-message assistant"><div class="bubble">¡Hola! Puedo ayudarte a revisar ventas, ganancias, inventario, cobranza y reportes. ¿Qué necesitas consultar hoy?</div></div>${chatHistory.map(m=>`<div class="chat-message ${m.role==='user'?'user':'assistant'}"><div class="bubble">${e(m.text).replace(/\n/g,'<br>')}${m.action&&pageNames[m.action]?'<button class="text-btn mt-2" data-page="'+e(m.action)+'">Abrir '+e(pageNames[m.action])+' '+icon('chevron',16)+'</button>':''}</div></div>`).join('')}${chatBusy?'<div class="chat-message assistant"><div class="bubble">Consultando…</div></div>':''}</div><div class="suggestions">${suggestions.map(s=>`<button class="suggestion" data-action="suggestion" data-value="${e(s)}" ${chatBusy?'disabled':''}>${e(s)}</button>`).join('')}</div><form id="chat-form" class="chat-form"><input class="form-control" id="chat-input" placeholder="Escribe tu consulta…" maxlength="500" required ${chatBusy?'disabled':''}><button class="btn btn-brand" aria-label="Enviar consulta" type="submit" ${chatBusy?'disabled':''}>${icon('send',20)}</button></form></section>`;
}
function reportView(){
  return head('Reportes','Genera y comparte reportes de tu negocio en formato CSV.')+section('Configura tu reporte',`<form id="report-form" class="report-form"><label>Tipo de reporte<select class="form-select" id="report-type">${['ventas','ganancias','inventario','cobranza'].map(t=>`<option value="${t}" ${reportType===t?'selected':''}>${pageNames[t]}</option>`).join('')}</select></label><label>Desde<input class="form-control" type="date" name="from" value="${e(range.from)}" required ${['inventario','cobranza'].includes(reportType)?'disabled':''}></label><label>Hasta<input class="form-control" type="date" name="to" value="${e(range.to)}" required ${['inventario','cobranza'].includes(reportType)?'disabled':''}></label><button type="submit" class="btn btn-brand">${icon('report',18)} Generar</button></form><p class="muted small mb-0 mt-3">Los reportes de inventario y cobranza muestran el estado actual. Ventas y ganancias utilizan el rango seleccionado.</p>`)+
  (reportData?section(reportData.title,`<div class="report-meta">${number(reportData.rows.length)} registros · Vista previa (hasta 50 filas)</div>`+table(reportData.columns,reportData.rows.slice(0,50).map(r=>r.map(e))),btn('Exportar CSV','export','download','btn-brand')):'<div class="panel empty">'+icon('report',36)+'<p>Selecciona un tipo de reporte para comenzar.</p></div>');
}
function settingsView(){return head('Ajustes','Configura la conexión y la seguridad de la aplicación.')+section('Conexión actual',`<div class="setting-row"><div><strong>Modo de operación</strong><p class="muted mb-0">${settings.mode==='demo'?'Datos de demostración':e(settings.baseUrl)}</p></div>${badge(settings.mode==='demo'?'Demo':'API','green')}</div><div class="setting-row"><div><strong>Cambiar servidor o modo</strong><p class="muted mb-0">Cierra la sesión actual antes de cambiar la conexión.</p></div>${btn('Cambiar','logout','settings')}</div>`)+section('Seguridad y privacidad',`<p>El token de acceso permanece en memoria y no se almacena en el dispositivo. Los indicadores se calculan en el servidor del negocio.</p><p class="mb-0">La aplicación no registra ventas ni modifica existencias. Únicamente prepara mensajes de cobranza para revisión.</p>`)+section('Acerca de',`<div class="setting-row"><div>${brand()}<p class="muted mb-0 mt-2">Versión 0.1.0 · proyecto base</p></div></div>`);}
function renderContent(){
  const main=document.querySelector('#main');if(!main)return;
  if(error){main.innerHTML=head(pageNames[page],'')+`<div class="panel"><div class="alert alert-danger" role="alert">${e(error)}</div>${btn('Reintentar','refresh','refresh','btn-brand')}</div>`;return;}
  if(loading){main.innerHTML=head(pageNames[page],'')+'<div class="panel loading" role="status"><span class="spinner-border spinner-border-sm"></span> Cargando información…</div>';return;}
  try{
    let html;
    switch(page){
      case 'dashboard':html=dashboardView(data);break;
      case 'ventas':html=salesView(data);break;
      case 'ganancias':html=salesView(data,true);break;
      case 'inventario':html=inventoryView(data);break;
      case 'cobranza':html=collectionsView(data);break;
      case 'agente':html=agentView();break;
      case 'reportes':html=reportView();break;
      default:html=settingsView();
    }
    main.innerHTML=html;
    const log=document.querySelector('#chat-log');if(log)log.scrollTop=log.scrollHeight;
  }catch(err){main.innerHTML=head(pageNames[page],'')+'<div class="alert alert-danger">La respuesta del servidor no coincide con el contrato de datos.</div>'+btn('Reintentar','refresh','refresh');console.error(err);}
}
async function load(){
  const id=++requestId;loading=['dashboard','ventas','ganancias','inventario','cobranza','agente'].includes(page);error='';renderContent();
  try{
    let result=null;
    if(page==='agente'&&settings.mode==='api'){
      chatHistory=[];
      result=await client.analysis(analysisSource,analysisDays);
    }
    if(page==='dashboard')result=await client.dashboard();
    if(page==='ventas'||page==='ganancias')result=await client.sales(range);
    if(page==='inventario')result=await client.inventory(inventoryDays);
    if(page==='cobranza')result=await client.collections();
    if(id!==requestId)return;data=result;
  }catch(err){if(id!==requestId)return;if(handleExpired(err))return;error=err.message;}
  finally{if(id===requestId&&user){loading=false;renderContent();}}
}
function navigate(p){if(!pageNames[p])return;page=p;drawer=false;reminderData=null;error='';loading=['dashboard','ventas','ganancias','inventario','cobranza','agente'].includes(page);shell();load();window.scrollTo(0,0);}
function resetSession(){analysisSource='joyeria';analysisDays=30;requestId++;user=null;client.token=null;chatHistory=[];chatBusy=false;reportData=null;reminderData=null;drawer=false;data=null;loading=false;error='';page='dashboard';loginView();}
function handleExpired(err){if(err.status===401&&user){loginError='Tu sesión ha vencido. Ingresa nuevamente.';resetSession();return true;}return false;}
function validRange(from,to){if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to||(+new Date(to)-+new Date(from))/86400000>365){toast('Selecciona un rango válido de máximo 366 días.');return false;}return true;}
async function ask(message){
  message=message.trim();if(!message||chatBusy)return;
  const session=client, currentUser=user, history=chatHistory.slice(-12).map(m=>({role:m.role,content:m.text}));
  chatHistory.push({role:'user',text:message});chatBusy=true;renderContent();
  const request=requestId;
  try{
    const r=data?.facts?answerLocal(data,message):await client.chat(message,history);
    if(user!==currentUser||client!==session||request!==requestId)return;
    if(typeof r?.reply!=='string')throw Error('Respuesta de agente incompatible.');
    chatHistory.push({role:'assistant',text:r.reply,action:r.action});
  }
  catch(err){if(user!==currentUser||client!==session||request!==requestId)return;if(handleExpired(err))return;chatHistory.push({role:'assistant',text:'No pude completar la consulta: '+err.message});}
  finally{if(user===currentUser&&client===session){chatBusy=false;if(page==='agente')renderContent();}}
}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Mensaje copiado.');}catch{const area=document.querySelector('#reminder-text');area?.focus();area?.select();toast('Selecciona y copia el mensaje manualmente.');}}
async function exportReport(){
  if(!reportData)return;
  const filename='colibri-'+reportType+'-'+new Date().toISOString().slice(0,10)+'.csv';
  const csv='\uFEFF'+csvString([reportData.columns,...reportData.rows]);
  try {
    if(Capacitor.isNativePlatform()){
      const result=await Filesystem.writeFile({path:filename,data:csv,directory:Directory.Cache,encoding:Encoding.UTF8});
      await Share.share({title:reportData.title,files:[result.uri],dialogTitle:'Compartir reporte CSV'});
    }else{
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Reporte descargado.');
    }
  }catch(err){toast('No se pudo compartir el reporte: '+err.message);}
}
app.addEventListener('submit',async ev=>{
  ev.preventDefault();const form=ev.target,submit=form.querySelector('[type="submit"]');
  if(form.id==='login-form'){
    loginError='';submit.disabled=true;
    try{
      settings=saveSettings({mode:settings.mode,baseUrl:settings.mode==='api'?form.querySelector('#server-url').value:settings.baseUrl});
      client=new Client(settings);user=await client.login(form.querySelector('#email')?.value,form.querySelector('#password')?.value);navigate('dashboard');
    }catch(err){loginError=err.message;loginView();}
  }
  if(form.id==='range-form'){const f=new FormData(form),from=f.get('from'),to=f.get('to');if(validRange(from,to)){range={from,to};period=0;load();}}
  if(form.id==='chat-form')ask(form.querySelector('#chat-input').value);
  if(form.id==='report-form'){
    const f=new FormData(form),from=f.get('from')||range.from,to=f.get('to')||range.to;if(!validRange(from,to))return;
    range={from,to};submit.disabled=true;const session=client, currentUser=user, selectedType=reportType;
    try{const r=await client.report(selectedType,range);if(user!==currentUser||client!==session||reportType!==selectedType)return;if(!Array.isArray(r?.columns)||!Array.isArray(r?.rows))throw Error('Reporte incompatible.');reportData=r;if(page==='reportes')renderContent();}
    catch(err){if(user===currentUser&&!handleExpired(err))toast(err.message);}
    finally{submit.disabled=false;}
  }
});
app.addEventListener('click',async ev=>{
  const button=ev.target.closest('button[data-action],button[data-page]');if(!button)return;
  const action=button.dataset.action,v=button.dataset.value;
  if(button.dataset.page&&user){navigate(button.dataset.page);return;}
  if(action==='analysis'&&user&&!chatBusy){
    if(['joyeria','servidores'].includes(v))analysisSource=v;
    if([1,7,30,90].includes(Number(v)))analysisDays=Number(v);
    await load();return;
  }
  if(action==='production'||(localApi&&action==='local')){
    settings={mode:'api',baseUrl:action==='production'?productionApi:localApi};
    loginError='';loginView();return;
  }
  if(action==='mode-demo'||action==='mode-api'){settings={...settings,mode:action==='mode-demo'?'demo':'api',baseUrl:document.querySelector('#server-url')?.value||settings.baseUrl||productionApi};loginError='';loginView();return;}
  if(!user)return;
  if(action==='logout'){button.disabled=true;try{await client.logout();}catch{toast('Sesión local cerrada. No se pudo confirmar la revocación en el servidor.');}loginError='';resetSession();return;}
  if(action==='refresh')load();
  if(action==='drawer'){drawer=true;shell();}
  if(action==='close-drawer'){drawer=false;shell();}
  if(action==='period'){period=Number(v);range=dateRange(period);load();}
  if(action==='inventory-filter'){inventoryFilter=v;renderContent();}
  if(action==='debt-filter'){debtFilter=v;renderContent();}
  if(action==='suggestion')ask(v);
  if(action==='reminder'){button.disabled=true;const currentUser=user;try{const r=await client.reminder(v);if(user===currentUser&&page==='cobranza'){reminderData=r;renderContent();}}catch(err){if(!handleExpired(err))toast(err.message);}finally{button.disabled=false;}}
  if(action==='close-reminder'){reminderData=null;renderContent();}
  if(action==='copy-reminder')copyText(document.querySelector('#reminder-text').value);
  if(action==='export')exportReport();
});
app.addEventListener('change',ev=>{
 if(ev.target.id==='inventory-days'){inventoryDays=Number(ev.target.value);load();}
 if(ev.target.id==='report-type'){reportType=ev.target.value;reportData=null;renderContent();}
});
app.addEventListener('input',ev=>{
 if(ev.target.id==='inventory-search'){
   search=ev.target.value;const pos=ev.target.selectionStart;renderContent();const input=document.querySelector('#inventory-search');input?.focus();input?.setSelectionRange(pos,pos);
 }
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&user){if(drawer){drawer=false;shell();}if(reminderData){reminderData=null;renderContent();}}});
loginView();
