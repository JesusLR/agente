import * as demo from './demo.js';
const KEY='colibri.settings.v1';
export const productionApi='https://joyeria-colibri.com.mx/api/colibri';
export const localApi=import.meta.env?.DEV && ['127.0.0.1','localhost'].includes(location.hostname)
  ? 'http://127.0.0.1:8765/api/mobile' : '';
export function readSettings(){
  try {const s=JSON.parse(localStorage.getItem(KEY)||'{}');return {mode:s.mode==='api'?'api':'demo',baseUrl:typeof s.baseUrl==='string'?s.baseUrl:''};}
  catch{return {mode:'demo',baseUrl:''};}
}
export function validateSettings(s){
  if(s.mode==='demo')return {mode:'demo',baseUrl:String(s.baseUrl||'')};
  const u=new URL(String(s.baseUrl||'').trim());
  if(localApi && u.href===localApi)return {mode:'api',baseUrl:localApi};
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Usa una URL HTTPS sin credenciales, parámetros ni fragmentos.');
  return {mode:'api',baseUrl:u.href.replace(/\/+$/,'')};
}
export function saveSettings(s){const v=validateSettings(s);localStorage.setItem(KEY,JSON.stringify(v));return v;}
export class Client {
  constructor(settings, fetcher=globalThis.fetch.bind(globalThis)){this.settings=settings;this.fetcher=fetcher;this.token=null;}
  async request(path,{method='GET',body,query,auth=true}={}){
    const url=new URL(this.settings.baseUrl+'/'+path.replace(/^\//,''));
    if(query)for(const [k,v] of Object.entries(query))url.searchParams.set(k,String(v));
    const headers={'Accept':'application/json'};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(auth){if(!this.token)throw Error('Inicia sesión primero.');headers.Authorization='Bearer '+this.token;}
    let response;
    const timeout=15000;
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),timeout);
    try {
      response=await this.fetcher(url.href,{method,headers,body:body!==undefined?JSON.stringify(body):undefined,signal:controller.signal,redirect:'error',credentials:'omit'});
      if(!response.ok){
        if(response.status===401&&auth)this.token=null;
        const error=new Error(response.status===401?'Credenciales inválidas o sesión vencida.':response.status===403?'No tienes permiso para esta operación.':response.status===429?'Demasiadas solicitudes. Intenta más tarde.':'El servidor respondió con un error ('+response.status+').');
        error.status=response.status;throw error;
      }
      if(response.status===204)return null;
      try{return await response.json();}catch{throw Error('El servidor no devolvió JSON válido.');}
    }catch(e){if(e.name==='AbortError')throw Error('La solicitud superó '+timeout/1000+' segundos.');if(e instanceof TypeError)throw Error('No se pudo conectar con la API. Revisa la URL, HTTPS, CORS e internet.');throw e;}
    finally{clearTimeout(timer);}
  }
  async login(email,password){
    if(this.settings.mode==='demo')return {name:'Jesús',email:'demo@colibri.test'};
    const result=await this.request('login',{method:'POST',body:{email,password,device_name:'Colibrí Assistant'},auth:false});
    if(typeof result?.token!=='string'||!result.token||!result.user?.name)throw Error('Respuesta de inicio de sesión incompatible.');
    this.token=result.token;return result.user;
  }
  async logout(){try{if(this.settings.mode==='api'&&this.token)await this.request('logout',{method:'POST'});}finally{this.token=null;}}
  async dashboard(){
    if(this.settings.mode==='demo')return demo.dashboard();
    try{return await this.request('dashboard');}
    catch(error){
      if(!(error.status>=500))throw error;
      return {unavailable:true,servers:await this.request('servidores')};
    }
  }
  async sales(range){return this.settings.mode==='demo'?demo.salesBetween(range):this.request('ventas',{query:range});}
  async analysis(source,days){
    try{return await this.request('analisis',{query:{source,days}});}
    catch(error){if(error.status===404)return null;throw error;}
  }
  async inventory(days){return this.settings.mode==='demo'?demo.inventory(days):this.request('inventario',{query:{days}});}
  async collections(){return this.settings.mode==='demo'?demo.collections():this.request('cobranza');}
  async reminder(id){return this.settings.mode==='demo'?demo.reminder(id):this.request('cobranza/recordatorios',{method:'POST',body:{id}});}
  async chat(message,history){return this.settings.mode==='demo'?demo.chat(message):this.request('agente/chat',{method:'POST',body:{message,history}});}
  async report(type,range){return this.settings.mode==='demo'?demo.report(type,range):this.request('reportes',{method:'POST',body:{type,...range}});}
}
