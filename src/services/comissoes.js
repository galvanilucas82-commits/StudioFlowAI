import { supabase, supabaseConfigured } from './supabase.js'

const chave = salonId => `studioflow_comissoes_${salonId}`

function iniciais(){
  return {
    regras:[
      {id:'r1',profissionalId:'prof-1',profissional:'Juliana Costa',servicoId:'serv-1',servico:'Coloração',percentual:25,ativo:true},
      {id:'r2',profissionalId:'prof-1',profissional:'Juliana Costa',servicoId:'serv-2',servico:'Escova',percentual:35,ativo:true},
      {id:'r3',profissionalId:'prof-2',profissional:'Carlos Mendes',servicoId:'serv-3',servico:'Corte masculino',percentual:40,ativo:true}
    ],
    metas:[
      {id:'m1',profissionalId:'prof-1',profissional:'Juliana Costa',mes:new Date().toISOString().slice(0,7),meta:8000,bonus:300},
      {id:'m2',profissionalId:'prof-2',profissional:'Carlos Mendes',mes:new Date().toISOString().slice(0,7),meta:6500,bonus:200}
    ],
    producao:[
      {id:'p1',profissionalId:'prof-1',profissional:'Juliana Costa',data:new Date().toISOString().slice(0,10),servico:'Coloração',valor:280,percentual:25,comissao:70,status:'confirmada'},
      {id:'p2',profissionalId:'prof-1',profissional:'Juliana Costa',data:new Date().toISOString().slice(0,10),servico:'Escova',valor:90,percentual:35,comissao:31.5,status:'confirmada'},
      {id:'p3',profissionalId:'prof-2',profissional:'Carlos Mendes',data:new Date().toISOString().slice(0,10),servico:'Corte masculino',valor:60,percentual:40,comissao:24,status:'confirmada'}
    ]
  }
}
function local(salonId){const raw=localStorage.getItem(chave(salonId));if(!raw){const d=iniciais();localStorage.setItem(chave(salonId),JSON.stringify(d));return d}try{return JSON.parse(raw)}catch{return iniciais()}}
function save(salonId,d){localStorage.setItem(chave(salonId),JSON.stringify(d))}

export async function carregarComissoes(salonId, mes){
  if(!supabaseConfigured){const d=local(salonId);return {...d,producao:d.producao.filter(x=>x.data.startsWith(mes)),metas:d.metas.filter(x=>x.mes===mes)}}
  const inicio=`${mes}-01`, fim=new Date(Number(mes.slice(0,4)),Number(mes.slice(5,7)),0).toISOString().slice(0,10)
  const [{data:regras,error:e1},{data:metas,error:e2},{data:producao,error:e3}] = await Promise.all([
    supabase.from('commission_rules').select('*').eq('salon_id',salonId),
    supabase.from('professional_goals').select('*').eq('salon_id',salonId).eq('month',inicio),
    supabase.from('commission_entries').select('*').eq('salon_id',salonId).gte('service_date',inicio).lte('service_date',fim)
  ])
  if(e1||e2||e3)throw e1||e2||e3
  return {regras,metas,producao}
}

export async function salvarRegra(payload,salonId){
  const item={...payload,percentual:Number(payload.percentual||0),ativo:payload.ativo!==undefined?Boolean(payload.ativo):true}
  if(!supabaseConfigured){const d=local(salonId);const i=d.regras.find(x=>x.id===payload.id);if(i)Object.assign(i,item);else d.regras.push({...item,id:crypto.randomUUID()});save(salonId,d);return}
  const db={salon_id:salonId,professional_id:payload.profissionalId,service_id:payload.servicoId,percentage:item.percentual,active:item.ativo}
  const q=payload.id?supabase.from('commission_rules').update(db).eq('id',payload.id):supabase.from('commission_rules').insert(db);const {error}=await q;if(error)throw error
}
export async function salvarMeta(payload,salonId){
  const item={...payload,meta:Number(payload.meta||0),bonus:Number(payload.bonus||0)}
  if(!supabaseConfigured){const d=local(salonId);const i=d.metas.find(x=>x.id===payload.id);if(i)Object.assign(i,item);else d.metas.push({...item,id:crypto.randomUUID()});save(salonId,d);return}
  const db={salon_id:salonId,professional_id:payload.profissionalId,month:`${payload.mes}-01`,target_amount:item.meta,bonus_amount:item.bonus};const q=payload.id?supabase.from('professional_goals').update(db).eq('id',payload.id):supabase.from('professional_goals').insert(db);const {error}=await q;if(error)throw error
}
export async function salvarProducao(payload,salonId){
  const valor=Number(payload.valor||0), percentual=Number(payload.percentual||0)
  const item={...payload,valor,percentual,comissao:valor*percentual/100,status:payload.status||'confirmada'}
  if(!supabaseConfigured){const d=local(salonId);const i=d.producao.find(x=>x.id===payload.id);if(i)Object.assign(i,item);else d.producao.push({...item,id:crypto.randomUUID()});save(salonId,d);return}
  const db={salon_id:salonId,professional_id:payload.profissionalId,service_date:payload.data,service_name:payload.servico,gross_amount:valor,percentage,commission_amount:item.comissao,status:item.status};const q=payload.id?supabase.from('commission_entries').update(db).eq('id',payload.id):supabase.from('commission_entries').insert(db);const {error}=await q;if(error)throw error
}
export async function removerComissao(tipo,id,salonId){if(!supabaseConfigured){const d=local(salonId);d[tipo]=d[tipo].filter(x=>x.id!==id);save(salonId,d);return}const tabela={regras:'commission_rules',metas:'professional_goals',producao:'commission_entries'}[tipo];const {error}=await supabase.from(tabela).delete().eq('id',id);if(error)throw error}
