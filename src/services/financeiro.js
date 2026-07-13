import { supabase, supabaseConfigured } from './supabase.js'
const KEY='studioflow_financeiro_v1'
const uid=()=>crypto.randomUUID?.()||String(Date.now()+Math.random())
const seed=[
{id:uid(),tipo:'receber',descricao:'Pacote de coloração',categoria:'servicos',valor:680,vencimento:new Date().toISOString().slice(0,7)+'-18',status:'pendente',forma:'pix',observacoes:'Cliente Mariana'},
{id:uid(),tipo:'pagar',descricao:'Aluguel do salão',categoria:'aluguel',valor:2400,vencimento:new Date().toISOString().slice(0,7)+'-10',status:'pago',forma:'pix',dataPagamento:new Date().toISOString().slice(0,10)},
{id:uid(),tipo:'pagar',descricao:'Reposição de produtos',categoria:'produtos',valor:890,vencimento:new Date().toISOString().slice(0,7)+'-22',status:'pendente',forma:'boleto'},
{id:uid(),tipo:'receber',descricao:'Venda de produtos',categoria:'produtos',valor:420,vencimento:new Date().toISOString().slice(0,7)+'-08',status:'recebido',forma:'cartao',dataPagamento:new Date().toISOString().slice(0,10)}]
function demo(){const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved)return saved;localStorage.setItem(KEY,JSON.stringify(seed));return seed}
const mapRow=x=>({id:x.id,tipo:x.type,descricao:x.description,categoria:x.category,valor:Number(x.amount),vencimento:x.due_date,status:x.status,forma:x.payment_method||'outro',observacoes:x.notes||'',dataPagamento:x.paid_at?.slice(0,10)||''})
export async function listarFinanceiro(salonId,mes){
 if(!supabaseConfigured)return demo().filter(x=>x.vencimento?.startsWith(mes))
 const inicio=mes+'-01', fim=new Date(Number(mes.slice(0,4)),Number(mes.slice(5,7)),0).toISOString().slice(0,10)
 const {data,error}=await supabase.from('financial_entries').select('*').eq('salon_id',salonId).gte('due_date',inicio).lte('due_date',fim).order('due_date')
 if(error)throw error;return (data||[]).map(mapRow)
}
export async function salvarLancamento(d,salonId){
 const item={id:d.id||uid(),tipo:d.tipo,descricao:d.descricao,categoria:d.categoria,valor:Number(d.valor),vencimento:d.vencimento,status:d.status,forma:d.forma,observacoes:d.observacoes||'',dataPagamento:['pago','recebido'].includes(d.status)?(d.dataPagamento||new Date().toISOString().slice(0,10)):''}
 if(!supabaseConfigured){const all=demo();const i=all.findIndex(x=>x.id===item.id);i>=0?all.splice(i,1,item):all.push(item);localStorage.setItem(KEY,JSON.stringify(all));return item}
 const payload={id:item.id,salon_id:salonId,type:item.tipo,description:item.descricao,category:item.categoria,amount:item.valor,due_date:item.vencimento,status:item.status,payment_method:item.forma,notes:item.observacoes,paid_at:item.dataPagamento||null}
 const {error}=await supabase.from('financial_entries').upsert(payload);if(error)throw error;return item
}
export async function alternarBaixa(id,statusAtual){
 if(!supabaseConfigured){const all=demo();const x=all.find(a=>a.id===id);if(x){const quitado=['pago','recebido'].includes(statusAtual);x.status=quitado?'pendente':(x.tipo==='pagar'?'pago':'recebido');x.dataPagamento=quitado?'':new Date().toISOString().slice(0,10);localStorage.setItem(KEY,JSON.stringify(all))}return}
 const {data,error}=await supabase.from('financial_entries').select('type').eq('id',id).single();if(error)throw error
 const quitado=['pago','recebido'].includes(statusAtual);const status=quitado?'pendente':(data.type==='pagar'?'pago':'recebido')
 const {error:e}=await supabase.from('financial_entries').update({status,paid_at:quitado?null:new Date().toISOString()}).eq('id',id);if(e)throw e
}
export async function removerLancamento(id){if(!supabaseConfigured){localStorage.setItem(KEY,JSON.stringify(demo().filter(x=>x.id!==id)));return}const {error}=await supabase.from('financial_entries').delete().eq('id',id);if(error)throw error}
