import { supabase, supabaseConfigured } from './supabase.js'

const CHAVE='studioflow_agenda_demo_v4'
const iniciais=[
 {id:'ag-1',clienteId:'cli-1',profissionalId:'pro-1',servicoId:'srv-1',data:'2026-07-14',inicio:'09:00',fim:'09:45',status:'confirmado',valor:55,observacoes:'Cliente prefere atendimento rápido.'},
 {id:'ag-2',clienteId:'cli-2',profissionalId:'pro-2',servicoId:'srv-3',data:'2026-07-14',inicio:'10:30',fim:'11:20',status:'pendente',valor:40,observacoes:''}
]
function local(){try{return JSON.parse(localStorage.getItem(CHAVE))||structuredClone(iniciais)}catch{return structuredClone(iniciais)}}
function save(d){localStorage.setItem(CHAVE,JSON.stringify(d))}
const minutos=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m}
export function calcularFim(inicio,duracao){const total=minutos(inicio)+Number(duracao||0);return `${String(Math.floor(total/60)%24).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`}
export function existeConflito(lista,payload){return lista.some(x=>x.id!==payload.id&&x.profissionalId===payload.profissionalId&&x.data===payload.data&&payload.inicio<x.fim&&payload.fim>x.inicio&&x.status!=='cancelado')}
export async function listarAgenda(salonId='demo-1',data){
 if(!supabaseConfigured){const d=local();return data?d.filter(x=>x.data===data):d}
 let q=supabase.from('appointments').select('*, clients(name,phone), professionals(name), appointment_services(service_id,services(name,duration_minutes))').eq('salon_id',salonId).order('starts_at')
 if(data){q=q.gte('starts_at',`${data}T00:00:00`).lt('starts_at',`${data}T23:59:59`)}
 const {data:rows,error}=await q;if(error)throw error
 return (rows||[]).map(x=>({id:x.id,clienteId:x.client_id,profissionalId:x.professional_id,servicoId:x.appointment_services?.[0]?.service_id||'',data:x.starts_at.slice(0,10),inicio:x.starts_at.slice(11,16),fim:x.ends_at.slice(11,16),status:({pending:'pendente',confirmed:'confirmado',in_service:'atendimento',completed:'finalizado',cancelled:'cancelado',no_show:'faltou'})[x.status]||x.status,valor:Number(x.total||0),observacoes:x.notes||''}))
}
export async function salvarAgendamento(payload,salonId='demo-1',agendaAtual=[]){
 const fim=payload.fim||calcularFim(payload.inicio,payload.duracao)
 const registro={...payload,fim,valor:Number(payload.valor||0)}
 if(existeConflito(agendaAtual,registro)) throw new Error('Já existe atendimento para este profissional nesse horário.')
 if(!supabaseConfigured){const d=local();const e=d.find(x=>x.id===payload.id);e?Object.assign(e,registro):d.unshift({...registro,id:crypto.randomUUID()});save(d);return}
 const status=({pendente:'pending',confirmado:'confirmed',atendimento:'in_service',finalizado:'completed',cancelado:'cancelled',faltou:'no_show'})[payload.status]||'pending'
 const row={salon_id:salonId,client_id:payload.clienteId,professional_id:payload.profissionalId,starts_at:`${payload.data}T${payload.inicio}:00`,ends_at:`${payload.data}T${fim}:00`,status,total:Number(payload.valor||0),notes:payload.observacoes||null}
 let id=payload.id
 if(id){const {error}=await supabase.from('appointments').update(row).eq('id',id);if(error)throw error;await supabase.from('appointment_services').delete().eq('appointment_id',id)}
 else{const {data,error}=await supabase.from('appointments').insert(row).select('id').single();if(error)throw error;id=data.id}
 const {error}=await supabase.from('appointment_services').insert({appointment_id:id,service_id:payload.servicoId,professional_id:payload.profissionalId,quantity:1,unit_price:Number(payload.valor||0)});if(error)throw error
}
export async function removerAgendamento(id){if(!supabaseConfigured){save(local().filter(x=>x.id!==id));return}const {error}=await supabase.from('appointments').delete().eq('id',id);if(error)throw error}
export async function mudarStatus(id,status){if(!supabaseConfigured){const d=local();const x=d.find(a=>a.id===id);if(x)x.status=status;save(d);return}const db=({pendente:'pending',confirmado:'confirmed',atendimento:'in_service',finalizado:'completed',cancelado:'cancelled',faltou:'no_show'})[status];const {error}=await supabase.from('appointments').update({status:db}).eq('id',id);if(error)throw error}
