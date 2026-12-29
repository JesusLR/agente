import test from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '../www/js/api.js';

test('El navegador recibe fetch con el contexto global',async t=>{
  t.mock.method(globalThis,'fetch',async function(){
    if(this!==globalThis)throw new TypeError('Illegal invocation');
    return Response.json({token:'test',user:{name:'Prueba'}});
  });
  const client=new Client({mode:'api',baseUrl:'https://test.local/api/mobile'});
  assert.equal((await client.login('test@example.com','test')).name,'Prueba');
});
