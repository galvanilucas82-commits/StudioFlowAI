import { supabase } from './supabase.js'

export async function carregarResumo(salonId){
  if (!supabase) return dadosDemonstracao()
  const hoje = new Date(); const inicio = new Date(hoje); inicio.setHours(0,0,0,0); const fim = new Date(hoje); fim.setHours(23,59,59,999)
  const [agenda, clientes, estoque] = await Promise.all([
    supabase.from('appointments').select('id,total,status,start_at').eq('salon_id',salonId).gte('start_at',inicio.toISOString()).lte('start_at',fim.toISOString()),
    supabase.from('clients').select('id,last_visit_at,birth_date').eq('salon_id',salonId),
    supabase.from('products').select('id,stock_quantity,min_stock').eq('salon_id',salonId)
  ])
  const compromissos = agenda.data ?? []; const pessoas = clientes.data ?? []; const produtos = estoque.data ?? []
  return {
    atendimentos: compromissos.length,
    faturamentoPrevisto: compromissos.filter(a=>!['cancelled','no_show'].includes(a.status)).reduce((s,a)=>s+Number(a.total||0),0),
    clientesRetorno: pessoas.filter(c=>c.last_visit_at && (Date.now()-new Date(c.last_visit_at).getTime())/86400000>45).length,
    estoqueBaixo: produtos.filter(p=>Number(p.stock_quantity)<=Number(p.min_stock)).length
  }
}
export function dadosDemonstracao(){return {atendimentos:18,faturamentoPrevisto:2340,clientesRetorno:5,estoqueBaixo:3}}
