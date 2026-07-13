import { supabase, supabaseConfigured } from './supabase.js'

const CHAVE = 'studioflow_master_demo_v3_modular'

export const MODULOS_PADRAO = [
  { id:'painel', nome:'Painel Inicial', descricao:'Resumo diário do salão', valor:0, obrigatorio:true },
  { id:'agenda', nome:'Agenda', descricao:'Agendamentos e controle de horários', valor:25 },
  { id:'clientes', nome:'Clientes', descricao:'Cadastro e histórico de clientes', valor:10 },
  { id:'servicos', nome:'Serviços', descricao:'Serviços, duração e preços', valor:5 },
  { id:'profissionais', nome:'Profissionais', descricao:'Equipe, horários e especialidades', valor:10 },
  { id:'caixa', nome:'Caixa', descricao:'Abertura, movimentações e fechamento', valor:15 },
  { id:'financeiro', nome:'Financeiro', descricao:'Contas a pagar e receber', valor:20 },
  { id:'comissoes', nome:'Comissões', descricao:'Comissões, metas e desempenho', valor:15 },
  { id:'estoque', nome:'Estoque', descricao:'Produtos, entradas, saídas e alertas', valor:15 },
  { id:'fidelidade', nome:'Fidelidade', descricao:'Pontos e benefícios', valor:10 },
  { id:'cliente360', nome:'Cliente 360°', descricao:'Relacionamento, histórico visual e fotos antes/depois', valor:30 },
  { id:'assistente', nome:'Assistente Inteligente', descricao:'Sugestões e oportunidades', valor:35 },
  { id:'relatorios', nome:'Relatórios Avançados', descricao:'Indicadores e análises', valor:20 },
  { id:'agendamento_online', nome:'Agendamento Online', descricao:'Link público para o cliente agendar', valor:20 },
  { id:'marketing', nome:'Marketing', descricao:'Campanhas e reativação de clientes', valor:25 }
]

const basicos = ['painel','agenda','clientes','servicos','profissionais','caixa']
const profissional = [...basicos,'financeiro','comissoes','estoque','fidelidade','cliente360','relatorios']
const completo = MODULOS_PADRAO.map(m=>m.id)

const dadosIniciais = {
  modulos: MODULOS_PADRAO,
  saloes: [
    { id:'demo-1', nome:'Espaço Bella', responsavel:'Fernanda Alves', email:'fernanda@demo.com', telefone:'(33) 98888-1100', status:'active', testeAte:'', vencimento:'2026-08-10', criadoEm:'2026-07-01', mensalidade:129.90, modulos:profissional },
    { id:'demo-2', nome:'Barbearia Central', responsavel:'Carlos Mendes', email:'carlos@demo.com', telefone:'(33) 97777-2200', status:'trial', testeAte:'2026-07-20', vencimento:'', criadoEm:'2026-07-08', mensalidade:69.90, modulos:basicos },
    { id:'demo-3', nome:'Studio Elegance', responsavel:'Márcia Lima', email:'marcia@demo.com', telefone:'(33) 96666-3300', status:'suspended', testeAte:'', vencimento:'2026-07-05', criadoEm:'2026-06-15', mensalidade:219.90, modulos:completo }
  ]
}

function normalizar(dados){
  const base = dados && typeof dados === 'object' ? dados : {}
  const modulos = Array.isArray(base.modulos) && base.modulos.length ? base.modulos : MODULOS_PADRAO
  const saloes = (base.saloes || []).map(s=>{
    let mods=Array.isArray(s.modulos) && s.modulos.length ? [...s.modulos] : [...basicos]
    if(mods.includes('historico')&&!mods.includes('cliente360'))mods.push('cliente360')
    mods=mods.filter(x=>x!=='historico')
    if(s.id==='demo-1'&&!mods.includes('cliente360'))mods.push('cliente360')
    return {...s,mensalidade:Number(s.mensalidade ?? 0),modulos:[...new Set(mods)]}
  })
  return { modulos, saloes }
}

function carregarLocal(){
  const salvo=localStorage.getItem(CHAVE)
  if(!salvo){localStorage.setItem(CHAVE,JSON.stringify(dadosIniciais));return structuredClone(dadosIniciais)}
  try{return normalizar(JSON.parse(salvo))}catch{return structuredClone(dadosIniciais)}
}
function salvarLocal(dados){localStorage.setItem(CHAVE,JSON.stringify(dados))}

export async function listarDadosMaster(){
  if(!supabaseConfigured)return carregarLocal()
  const [{data:modulos,error:erroModulos},{data:saloes,error:erroSaloes}] = await Promise.all([
    supabase.from('modules').select('*').eq('active',true).order('sort_order'),
    supabase.from('salons').select('*').order('created_at',{ascending:false})
  ])
  if(erroModulos||erroSaloes)throw erroModulos||erroSaloes
  return {
    modulos:modulos.map(m=>({id:m.code,nome:m.name,descricao:m.description||'',valor:Number(m.suggested_price||0),obrigatorio:m.required})),
    saloes:saloes.map(s=>({id:s.id,nome:s.trade_name||s.name,responsavel:s.settings?.responsavel||'',email:s.email||'',telefone:s.phone||'',status:s.status,testeAte:s.trial_ends_at?.slice(0,10)||'',vencimento:s.subscription_ends_at?.slice(0,10)||'',criadoEm:s.created_at?.slice(0,10),mensalidade:Number(s.monthly_price||0),modulos:s.enabled_modules||['painel']}))
  }
}

export async function salvarSalao(payload){
  const modulos=Array.isArray(payload.modulos)?payload.modulos:[payload.modulos].filter(Boolean)
  if(!modulos.includes('painel'))modulos.unshift('painel')
  const registroNormalizado={...payload,mensalidade:Number(payload.mensalidade||0),modulos}
  if(!supabaseConfigured){
    const dados=carregarLocal();const existente=dados.saloes.find(s=>s.id===payload.id)
    if(existente)Object.assign(existente,registroNormalizado)
    else dados.saloes.unshift({...registroNormalizado,id:crypto.randomUUID(),criadoEm:new Date().toISOString().slice(0,10)})
    salvarLocal(dados);return
  }
  const registro={name:payload.nome,trade_name:payload.nome,email:payload.email,phone:payload.telefone,status:payload.status,trial_ends_at:payload.testeAte||null,subscription_ends_at:payload.vencimento||null,monthly_price:Number(payload.mensalidade||0),enabled_modules:modulos,settings:{responsavel:payload.responsavel}}
  const consulta=payload.id?supabase.from('salons').update(registro).eq('id',payload.id):supabase.from('salons').insert(registro)
  const {error}=await consulta;if(error)throw error
}

export async function alterarStatusSalao(id,status){
  if(!supabaseConfigured){const dados=carregarLocal();const salao=dados.saloes.find(s=>s.id===id);if(salao)salao.status=status;salvarLocal(dados);return}
  const {error}=await supabase.from('salons').update({status}).eq('id',id);if(error)throw error
}

export async function salvarModulo(payload){
  const registro={...payload,valor:Number(payload.valor||0),obrigatorio:Boolean(payload.obrigatorio)}
  if(!supabaseConfigured){const dados=carregarLocal();const existente=dados.modulos.find(m=>m.id===payload.id);if(existente)Object.assign(existente,registro);else dados.modulos.push({...registro,id:payload.codigo||crypto.randomUUID()});salvarLocal(dados);return}
  const db={code:payload.id||payload.codigo,name:payload.nome,description:payload.descricao,suggested_price:Number(payload.valor||0),required:Boolean(payload.obrigatorio),active:true}
  const {error}=await supabase.from('modules').upsert(db,{onConflict:'code'});if(error)throw error
}

export function obterSalaoDemo(id){return carregarLocal().saloes.find(s=>s.id===id)||carregarLocal().saloes[0]}
