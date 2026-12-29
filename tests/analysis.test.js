import test from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '../www/js/api.js';
import {analysisPanel,answerLocal} from '../www/js/analysis.js';

const api=fetcher=>{
  const client=new Client({mode:'api',baseUrl:'https://example.org/api/colibri'},fetcher);
  client.token='test';
  return client;
};

test('Resuelve las preguntas sin acceso a un proveedor externo',()=>{
  assert.equal(Client.prototype.analyze,undefined);
  const snapshot={source:'joyeria',facts:{current:{sales:500},previous:{sales:400},salesChangePct:25}};
  assert.match(answerLocal(snapshot,'ventas').reply,/25%/);
});
test('Conserva compatibilidad solo ante una ruta inexistente',async()=>{
  assert.equal(await api(()=>new Response(null,{status:404})).analysis('joyeria',30),null);
  await assert.rejects(api(()=>new Response(null,{status:401})).analysis('joyeria',30),{status:401});

});
test('Las mediciones y el texto del chat no se ejecutan como HTML',()=>{
  const snapshot={source:'servidores',at:new Date(),ai:true,facts:{checks:[{service:'<script>',online:true,at:new Date(),ms:3}]}};
  const html=analysisPanel(snapshot,30,[{role:'assistant',text:'<script>'}],false);
  assert.doesNotMatch(html,/<script>/);
  assert.match(html,/Disponible/);
  assert.doesNotMatch(html,/Ganancia bruta/);
});
test('Sin clave presenta indicadores y distingue costos desconocidos',()=>{
  const period={from:'2026-01-01',to:'2026-01-07',sales:500,linesWithoutCost:1};
  const html=analysisPanel({source:'joyeria',at:new Date(),ai:false,facts:{current:period,previous:period,stock90:{},receivables:{}}},7,[],false);
  assert.match(html,/Sin base/);
  assert.match(html,/Respuestas por reglas/);
  assert.match(html,/chat-form/);
});
