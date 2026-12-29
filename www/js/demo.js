import {daysAgo,dateRange,money,normalize} from './utils.js';
export const products = [
  {id:1,name:'Cadena Cartier 14K',sku:'COL-001',category:'Cadenas',stock:3,minStock:4,price:2850,cost:1790},
  {id:2,name:'Aretes mini corazón',sku:'COL-002',category:'Aretes',stock:12,minStock:5,price:490,cost:250},
  {id:3,name:'Pulsera tejidos 925',sku:'COL-003',category:'Pulseras',stock:2,minStock:3,price:780,cost:420},
  {id:4,name:'Anillo solitario 14K',sku:'COL-004',category:'Anillos',stock:1,minStock:2,price:3650,cost:2350},
  {id:5,name:'Dije colibrí plata',sku:'COL-005',category:'Dijes',stock:8,minStock:3,price:620,cost:320},
  {id:6,name:'Cadena fina 10K',sku:'COL-006',category:'Cadenas',stock:6,minStock:3,price:1950,cost:1200},
  {id:7,name:'Aretes argolla clásica',sku:'COL-007',category:'Aretes',stock:9,minStock:4,price:540,cost:280},
  {id:8,name:'Pulsera perlas',sku:'COL-008',category:'Pulseras',stock:5,minStock:2,price:890,cost:510}
];
const sales = [];
let seq=1;
for(let day=0;day<90;day++){
  if(day%7===5) continue;
  const count=day===0?4:1+day%3;
  for(let i=0;i<count;i++){
    const pool=day>65?products:products.slice(0,6);
    const p=pool[(day*3+i*2)%pool.length], quantity=1+(day+i)%2;
    sales.push({id:seq,folio:'V-'+String(seq++).padStart(4,'0'),date:daysAgo(day),productId:p.id,product:p.name,quantity,total:p.price*quantity,cost:p.cost*quantity});
  }
}
const debts = [
  {id:1,customer:'Cliente demo 01',reference:'AP-1032',balance:1450,dueDate:daysAgo(8)},
  {id:2,customer:'Cliente demo 02',reference:'AP-1045',balance:850,dueDate:daysAgo(3)},
  {id:3,customer:'Cliente demo 03',reference:'AP-1049',balance:2100,dueDate:daysAgo(1)},
  {id:4,customer:'Cliente demo 04',reference:'AP-1051',balance:600,dueDate:daysAgo(-2)},
  {id:5,customer:'Cliente demo 05',reference:'AP-1053',balance:950,dueDate:daysAgo(-5)}
];
export function salesBetween({from,to}=dateRange(7)){
  const items=sales.filter(s=>s.date>=from&&s.date<=to);
  const total=items.reduce((a,s)=>a+s.total,0), cost=items.reduce((a,s)=>a+s.cost,0);
  const byDate=new Map(), byProduct=new Map();
  for(const s of items){
    byDate.set(s.date,(byDate.get(s.date)||0)+s.total);
    const p=byProduct.get(s.productId)||{id:s.productId,name:s.product,quantity:0,total:0};
    p.quantity+=s.quantity;p.total+=s.total;byProduct.set(s.productId,p);
  }
  // Include zero-sales dates, limited to the allowed query range.
  const series=[]; let day=new Date(from+'T12:00:00');
  for(let i=0;i<366 && !isNaN(day) && day<=new Date(to+'T12:00:00');i++){
    const d=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');
    series.push({date:d,total:byDate.get(d)||0});day.setDate(day.getDate()+1);
  }
  return {from,to,total,cost,profit:total-cost,count:items.length,series,bestSellers:[...byProduct.values()].sort((a,b)=>b.total-a.total),items};
}
export function inventory(days=60){
  return products.map(p=>{
    const last=sales.find(s=>s.productId===p.id)?.date||null;
    return {...p,lastSale:last,lowStock:p.stock<=p.minStock,slowMoving:!last||last<daysAgo(days)};
  });
}
export function collections(){
  return debts.map(d=>({...d,overdue:d.dueDate<daysAgo(0)}));
}
export function dashboard(){
  const today=salesBetween(dateRange(1)), week=salesBetween(dateRange(7)), prev=salesBetween({from:daysAgo(13),to:daysAgo(7)}), inv=inventory(), due=collections();
  return {todaySales:today.total,todayProfit:today.profit,todayCount:today.count,weekSales:week.total,
    previousWeekSales:prev.total,series:week.series,pendingBalance:due.reduce((a,x)=>a+x.balance,0),
    overdueCount:due.filter(x=>x.overdue).length,pendingCount:due.length,
    lowStockCount:inv.filter(x=>x.lowStock).length,slowMovingCount:inv.filter(x=>x.slowMoving).length,
    bestSellers:week.bestSellers.slice(0,4),recentSales:today.items.slice(0,4)};
}
export function reminder(id){
  const d=debts.find(x=>x.id===Number(id));
  if(!d) throw Error('Apartado no encontrado.');
  return {message:`Hola, ${d.customer}. Te recordamos que tu apartado ${d.reference} tiene un saldo pendiente de ${money(d.balance)}. Si ya realizaste tu abono, puedes ignorar este mensaje. ¡Gracias por tu preferencia! — Joyería Colibrí`};
}
export function report(type, range){
  if(type==='inventario') return {title:'Reporte de inventario',columns:['SKU','Producto','Existencias','Mínimo','Última venta'],rows:inventory().map(p=>[p.sku,p.name,p.stock,p.minStock,p.lastSale||'Sin ventas'])};
  if(type==='cobranza')return {title:'Reporte de cobranza',columns:['Referencia','Cliente','Saldo MXN','Vencimiento','Estado'],rows:collections().map(d=>[d.reference,d.customer,d.balance,d.dueDate,d.overdue?'Vencido':'Pendiente'])};
  const s=salesBetween(range);
  if(type==='ganancias')return {title:'Reporte de ganancias brutas',columns:['Fecha','Folio','Venta MXN','Costo MXN','Ganancia bruta MXN'],rows:s.items.map(x=>[x.date,x.folio,x.total,x.cost,x.total-x.cost])};
  return {title:'Reporte de ventas',columns:['Fecha','Folio','Producto','Cantidad','Total MXN'],rows:s.items.map(x=>[x.date,x.folio,x.product,x.quantity,x.total])};
}
export function chat(message){
  const t=normalize(message), d=dashboard(), range=/mes|30 dias/.test(t)?dateRange(30):/semana|7 dias/.test(t)?dateRange(7):dateRange(1), s=salesBetween(range);
  if(/recordatorio|cobranza|abono|adeudo|deuda|vencid/.test(t)) return {reply:`Hay ${d.pendingCount} apartados con saldo pendiente (${money(d.pendingBalance)}), de los cuales ${d.overdueCount} están vencidos. En Cobranza puedes revisar los detalles y preparar mensajes sin enviarlos.`,action:'cobranza'};
  if(/sin movimiento|no se venden|sin venta|rotacion/.test(t))return {reply:`Hay ${d.slowMovingCount} productos sin venta en los últimos 60 días: ${inventory().filter(p=>p.slowMoving).map(p=>p.name).join(', ')||'ninguno'}.`,action:'inventario'};
  if(/stock|inventario|existencia/.test(t))return {reply:`Hay ${d.lowStockCount} productos en el nivel mínimo o por debajo: ${inventory().filter(p=>p.lowStock).map(p=>p.name+' ('+p.stock+')').join(', ')}.`,action:'inventario'};
  if(/reporte|excel|csv/.test(t))return {reply:'Puedes generar un reporte de ventas, ganancias, inventario o cobranza desde Reportes y exportarlo como CSV.',action:'reportes'};
  if(/mejor|mas vendido|tendencia|comparar|comportamiento/.test(t)){
    const delta=d.previousWeekSales?(d.weekSales-d.previousWeekSales)/d.previousWeekSales*100:0;
    return {reply:`En 7 días, las ventas fueron de ${money(d.weekSales)} (${delta>=0?'+':''}${delta.toFixed(1)}% frente a los 7 días anteriores). El producto con mayor importe fue ${salesBetween(dateRange(7)).bestSellers[0]?.name||'ninguno'}.`,action:'ventas'};
  }
  if(/ganancia|utilidad|beneficio/.test(t))return {reply:`Del ${s.from} al ${s.to}, la ganancia bruta simulada es ${money(s.profit)}: ventas ${money(s.total)} menos costo de mercancía ${money(s.cost)}. No incluye gastos operativos.`,action:'ganancias'};
  if(/venta|vendi|ingreso/.test(t))return {reply:`Del ${s.from} al ${s.to}, registraste ${s.count} partidas de venta por ${money(s.total)}.`,action:'ventas'};
  return {reply:'Estoy en modo demostración, sin IA conectada. Puedo responder sobre ventas, ganancias, inventario, cobranza, tendencias y reportes. Prueba «¿Cuánto vendí esta semana?».'};
}
