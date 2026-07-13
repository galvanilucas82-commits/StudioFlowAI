import { supabase, supabaseConfigured } from './supabase.js'

const KEY='studioflow_cliente360_demo_v1'
const demo={
  perfis:{
    'cli-1':{clienteId:'cli-1',nivel:'Ouro',alergias:'Sensibilidade a produtos com amônia.',preferencias:'Prefere atendimento pela manhã, café sem açúcar e secador em temperatura média.',formula:'Coloração 7.1 + OX 30 volumes, pausa de 35 minutos.',alerta:'Confirmar produto sem amônia antes de iniciar.',profissionalFavorito:'Juliana Costa',servicoFavorito:'Coloração',totalGasto:8420,visitas:76,ticketMedio:110.79,ultimaVisita:'2026-07-01',proximaVisita:'2026-07-24T15:00',pontos:1250},
    'cli-2':{clienteId:'cli-2',nivel:'Prata',alergias:'',preferencias:'Prefere água gelada e atendimento silencioso.',formula:'Tonalizante 6.0, sem amônia.',alerta:'',profissionalFavorito:'Juliana Costa',servicoFavorito:'Escova',totalGasto:2380,visitas:24,ticketMedio:99.17,ultimaVisita:'2026-05-28',proximaVisita:'',pontos:420}
  },
  historicos:[
    {id:'hist-1',clienteId:'cli-1',data:'2026-07-01',servico:'Coloração',profissional:'Juliana Costa',valor:280,produtos:'Coloração 7.1, OX 30 volumes',formula:'35 min de pausa',observacoes:'Resultado uniforme e brilho intenso.',antes:'',depois:''},
    {id:'hist-2',clienteId:'cli-1',data:'2026-04-05',servico:'Progressiva',profissional:'Juliana Costa',valor:320,produtos:'Linha profissional sem formol',formula:'Prancha 210°C',observacoes:'Cliente satisfeita; manter hidratação semanal.',antes:'',depois:''}
  ]
}
function load(){try{return JSON.parse(localStorage.getItem(KEY))||structuredClone(demo)}catch{return structuredClone(demo)}}
function save(v){localStorage.setItem(KEY,JSON.stringify(v))}

export async function carregarCliente360(salonId,clienteId){
 if(!supabaseConfigured){const d=load();return {perfil:d.perfis[clienteId]||{clienteId,nivel:'Bronze',totalGasto:0,visitas:0,ticketMedio:0,pontos:0},historicos:d.historicos.filter(x=>x.clienteId===clienteId).sort((a,b)=>b.data.localeCompare(a.data))}}
 const [{data:perfil,error:e1},{data:historicos,error:e2}]=await Promise.all([
  supabase.from('client_profiles_360').select('*').eq('salon_id',salonId).eq('client_id',clienteId).maybeSingle(),
  supabase.from('client_visual_history').select('*').eq('salon_id',salonId).eq('client_id',clienteId).order('service_date',{ascending:false})
 ])
 if(e1||e2) throw e1||e2
 return {perfil:perfil?mapPerfil(perfil):{clienteId,nivel:'Bronze',totalGasto:0,visitas:0,ticketMedio:0,pontos:0},historicos:(historicos||[]).map(mapHistorico)}
}
function mapPerfil(x){return {clienteId:x.client_id,nivel:x.level||'Bronze',alergias:x.allergies||'',preferencias:x.preferences||'',formula:x.favorite_formula||'',alerta:x.important_alert||'',profissionalFavorito:x.favorite_professional||'',servicoFavorito:x.favorite_service||'',totalGasto:Number(x.total_spent||0),visitas:Number(x.visit_count||0),ticketMedio:Number(x.average_ticket||0),ultimaVisita:x.last_visit||'',proximaVisita:x.next_visit||'',pontos:Number(x.loyalty_points||0)}}
function mapHistorico(x){return {id:x.id,clienteId:x.client_id,data:x.service_date,servico:x.service_name,profissional:x.professional_name,valor:Number(x.amount||0),produtos:x.products_used||'',formula:x.formula||'',observacoes:x.notes||'',antes:x.before_image||'',depois:x.after_image||''}}
export async function salvarPerfil360(payload,salonId,clienteId){
 const r={...payload,clienteId,totalGasto:Number(payload.totalGasto||0),visitas:Number(payload.visitas||0),ticketMedio:Number(payload.ticketMedio||0),pontos:Number(payload.pontos||0)}
 if(!supabaseConfigured){const d=load();d.perfis[clienteId]=r;save(d);return}
 const row={salon_id:salonId,client_id:clienteId,level:r.nivel,allergies:r.alergias||null,preferences:r.preferencias||null,favorite_formula:r.formula||null,important_alert:r.alerta||null,favorite_professional:r.profissionalFavorito||null,favorite_service:r.servicoFavorito||null,total_spent:r.totalGasto,visit_count:r.visitas,average_ticket:r.ticketMedio,last_visit:r.ultimaVisita||null,next_visit:r.proximaVisita||null,loyalty_points:r.pontos}
 const {error}=await supabase.from('client_profiles_360').upsert(row,{onConflict:'salon_id,client_id'});if(error)throw error
}
export async function salvarHistoricoVisual(payload,salonId,clienteId){
 const r={...payload,clienteId,valor:Number(payload.valor||0)}
 if(!supabaseConfigured){const d=load();const old=d.historicos.find(x=>x.id===payload.id);old?Object.assign(old,r):d.historicos.unshift({...r,id:crypto.randomUUID()});save(d);return}
 const row={salon_id:salonId,client_id:clienteId,service_date:r.data,service_name:r.servico,professional_name:r.profissional,amount:r.valor,products_used:r.produtos||null,formula:r.formula||null,notes:r.observacoes||null,before_image:r.antes||null,after_image:r.depois||null}
 const q=payload.id?supabase.from('client_visual_history').update(row).eq('id',payload.id):supabase.from('client_visual_history').insert(row);const {error}=await q;if(error)throw error
}
export async function removerHistoricoVisual(id){if(!supabaseConfigured){const d=load();d.historicos=d.historicos.filter(x=>x.id!==id);save(d);return}const {error}=await supabase.from('client_visual_history').delete().eq('id',id);if(error)throw error}
