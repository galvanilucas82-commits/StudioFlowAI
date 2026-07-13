import { supabase, supabaseConfigured } from './supabase.js'

const CHAVE = 'studioflow_cadastros_demo_v3'
const iniciais = {
  clientes: [
    { id:'cli-1', nome:'Maria Silva', telefone:'(33) 98888-1010', nascimento:'1990-08-14', status:'ativo' },
    { id:'cli-2', nome:'Ana Paula', telefone:'(33) 97777-2020', nascimento:'1986-11-09', status:'ativo' }
  ],
  profissionais: [
    { id:'pro-1', nome:'Juliana Costa', telefone:'(33) 96666-3030', especialidade:'Cabeleireira', comissao:40, status:'ativo', inicio:'08:00', fim:'18:00' },
    { id:'pro-2', nome:'Camila Rocha', telefone:'(33) 95555-4040', especialidade:'Manicure', comissao:35, status:'ativo', inicio:'09:00', fim:'19:00' }
  ],
  servicos: [
    { id:'srv-1', nome:'Escova', categoria:'Cabelo', duracao:45, valor:55, comissao:40, status:'ativo' },
    { id:'srv-2', nome:'Coloração', categoria:'Cabelo', duracao:120, valor:180, comissao:35, status:'ativo' },
    { id:'srv-3', nome:'Manicure', categoria:'Unhas', duracao:50, valor:40, comissao:35, status:'ativo' }
  ]
}

function carregarLocal(){
  try { return JSON.parse(localStorage.getItem(CHAVE)) || structuredClone(iniciais) }
  catch { return structuredClone(iniciais) }
}
function salvarLocal(d){ localStorage.setItem(CHAVE, JSON.stringify(d)) }
function normalizarStatus(v){ return v === 'inativo' ? 'inativo' : 'ativo' }

export async function listarCadastros(salonId='demo-1'){
  if(!supabaseConfigured) return carregarLocal()
  const [{data:clientes,error:e1},{data:profissionais,error:e2},{data:servicos,error:e3}] = await Promise.all([
    supabase.from('clients').select('*').eq('salon_id',salonId).order('name'),
    supabase.from('professionals').select('*').eq('salon_id',salonId).order('name'),
    supabase.from('services').select('*').eq('salon_id',salonId).order('name')
  ])
  if(e1||e2||e3) throw e1||e2||e3
  return {
    clientes:(clientes||[]).map(x=>({id:x.id,nome:x.name,telefone:x.phone||'',nascimento:x.birth_date||'',status:x.active===false?'inativo':'ativo'})),
    profissionais:(profissionais||[]).map(x=>({id:x.id,nome:x.name,telefone:x.phone||'',especialidade:x.specialty||'',comissao:Number(x.commission_percent||0),status:x.active===false?'inativo':'ativo',inicio:x.work_start?.slice(0,5)||'08:00',fim:x.work_end?.slice(0,5)||'18:00'})),
    servicos:(servicos||[]).map(x=>({id:x.id,nome:x.name,categoria:x.category||'',duracao:x.duration_minutes||0,valor:Number(x.price||0),comissao:Number(x.commission_percent||0),status:x.active===false?'inativo':'ativo'}))
  }
}

export async function salvarCliente(payload,salonId='demo-1'){
  if(!supabaseConfigured){const d=carregarLocal();const e=d.clientes.find(x=>x.id===payload.id);const r={id:payload.id,nome:payload.nome,telefone:payload.telefone,nascimento:payload.nascimento||'',status:normalizarStatus(payload.status)};e?Object.assign(e,r):d.clientes.unshift({...r,id:crypto.randomUUID()});salvarLocal(d);return}
  const r={salon_id:salonId,name:payload.nome,phone:payload.telefone,birth_date:payload.nascimento||null,active:payload.status!=='inativo'}
  const q=payload.id?supabase.from('clients').update(r).eq('id',payload.id):supabase.from('clients').insert(r);const {error}=await q;if(error)throw error
}
export async function salvarProfissional(payload,salonId='demo-1'){
  if(!supabaseConfigured){const d=carregarLocal();const e=d.profissionais.find(x=>x.id===payload.id);const r={...payload,comissao:Number(payload.comissao||0),status:normalizarStatus(payload.status)};e?Object.assign(e,r):d.profissionais.unshift({...r,id:crypto.randomUUID()});salvarLocal(d);return}
  const r={salon_id:salonId,name:payload.nome,phone:payload.telefone,specialty:payload.especialidade,commission_percent:Number(payload.comissao||0),work_start:payload.inicio,work_end:payload.fim,active:payload.status!=='inativo'}
  const q=payload.id?supabase.from('professionals').update(r).eq('id',payload.id):supabase.from('professionals').insert(r);const {error}=await q;if(error)throw error
}
export async function salvarServico(payload,salonId='demo-1'){
  if(!supabaseConfigured){const d=carregarLocal();const e=d.servicos.find(x=>x.id===payload.id);const r={...payload,duracao:Number(payload.duracao||0),valor:Number(payload.valor||0),comissao:Number(payload.comissao||0),status:normalizarStatus(payload.status)};e?Object.assign(e,r):d.servicos.unshift({...r,id:crypto.randomUUID()});salvarLocal(d);return}
  const r={salon_id:salonId,name:payload.nome,category:payload.categoria,duration_minutes:Number(payload.duracao||0),price:Number(payload.valor||0),commission_percent:Number(payload.comissao||0),active:payload.status!=='inativo'}
  const q=payload.id?supabase.from('services').update(r).eq('id',payload.id):supabase.from('services').insert(r);const {error}=await q;if(error)throw error
}
export async function removerCadastro(tipo,id){
  if(!supabaseConfigured){const d=carregarLocal();d[tipo]=d[tipo].filter(x=>x.id!==id);salvarLocal(d);return}
  const tabela={clientes:'clients',profissionais:'professionals',servicos:'services'}[tipo];const {error}=await supabase.from(tabela).delete().eq('id',id);if(error)throw error
}
