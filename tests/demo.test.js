import test from 'node:test';
import assert from 'node:assert/strict';
import * as demo from '../www/js/demo.js';
import {Client,validateSettings} from '../www/js/api.js';
import {dateRange,csvString} from '../www/js/utils.js';

test('totales y ganancias coinciden con ventas simuladas',()=>{
  const s=demo.salesBetween(dateRange(30));
  assert.equal(s.total,s.items.reduce((a,x)=>a+x.total,0));
  assert.equal(s.profit,s.total-s.cost);
  assert.equal(s.total,s.series.reduce((a,x)=>a+x.total,0));
  assert.equal(s.series.length,30);
  assert.equal(s.count,s.items.length);
});
test('dashboard y alertas son consistentes',()=>{
  const d=demo.dashboard();
  assert.equal(d.todaySales,demo.salesBetween(dateRange(1)).total);
  assert.equal(d.pendingBalance,demo.collections().reduce((a,x)=>a+x.balance,0));
  assert.equal(d.lowStockCount,demo.inventory().filter(x=>x.lowStock).length);
  assert.equal(d.slowMovingCount,demo.inventory().filter(x=>x.slowMoving).length);
  assert.ok(d.slowMovingCount>0);
  assert.ok(d.overdueCount>0);
});
test('reportes, recordatorios, agente y CSV',()=>{
  assert.equal(demo.report('ventas',dateRange(7)).rows.length,demo.salesBetween(dateRange(7)).count);
  assert.match(demo.reminder(1).message,/AP-1032/);
  assert.equal(demo.chat('¿Qué productos no se venden?').action,'inventario');
  assert.equal(demo.chat('¿Cuánto vendí hoy?').action,'ventas');
  assert.equal(demo.chat('¿Qué ganancias tengo esta semana?').action,'ganancias');
  assert.match(csvString([['=1+1','Hola, "mundo"']]),/"'=1\+1","Hola, ""mundo"""/);
});
test('configuración exige HTTPS y rechaza credenciales en URL',()=>{
  assert.throws(()=>validateSettings({mode:'api',baseUrl:'http://test.local'}));
  assert.throws(()=>validateSettings({mode:'api',baseUrl:'https://user:pass@test.local/api'}));
  assert.equal(validateSettings({mode:'api',baseUrl:'https://test.local/api/mobile/'}).baseUrl,'https://test.local/api/mobile');
});
test('cliente API realiza autenticación sin enviar token al login y respeta 401',async()=>{
  let call=0;
  const mock=async(url,options)=>{
    call++;
    if(call===1){assert.equal(url,'https://test.local/api/mobile/login');assert.equal(options.headers.Authorization,undefined);return new Response(JSON.stringify({token:'test-token',user:{name:'Demo'}}),{status:200});}
    assert.equal(options.headers.Authorization,'Bearer test-token');
    if(call===2){assert.match(url,/ventas\?from=/);return new Response(JSON.stringify({total:0}),{status:200});}
    return new Response('',{status:401});
  };
  const c=new Client({mode:'api',baseUrl:'https://test.local/api/mobile'},mock);
  await c.login('a@example.test','demo');assert.equal((await c.sales(dateRange(7))).total,0);
  await assert.rejects(c.dashboard(),err=>err.status===401);
  assert.equal(c.token,null);
});
