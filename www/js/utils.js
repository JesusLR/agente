export const money = n => new Intl.NumberFormat('es-MX', {style:'currency',currency:'MXN',minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n)||0);
export const number = n => new Intl.NumberFormat('es-MX').format(Number(n)||0);
export function isoDate(date = new Date()) {
  const d = new Date(date);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
export function daysAgo(n) { const d=new Date(); d.setDate(d.getDate()-n); return isoDate(d); }
export const shortDate = str => new Date(str+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'short'});
export const dateRange = n => ({from:daysAgo(n-1),to:daysAgo(0)});
export const escape = value => String(value??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function csvString(rows) {
  return rows.map(row=>row.map(value=>{
    let str=String(value??'');
    // Prevent spreadsheet formula injection in untrusted text fields.
    if(typeof value==='string' && /^[\s]*[=+\-@\t\r]/.test(str)) str="'"+str;
    return '"'+str.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n');
}
export function normalize(text) {return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
