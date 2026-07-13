import { supabase, supabaseConfigured } from './supabase.js'

const CHAVE='studioflow_caixa_demo_v5'
const hoje=()=>new Date().toISOString().slice(0,10)
const iniciais={
  sessoes:[{id:'cx-1',salonId:'demo-1',data:hoje(),abertoEm:`${hoje()}T08:00:00`,fechadoEm:'',saldoInicial:150,status:'aberto',observacoes:'Caixa principal'}],
  movimentos:[
    {id:'mov-1',sessaoId:'cx-1',tipo:'entrada',categoria:'servico',descricao:'Escova - Maria Silva',forma:'pix',valor:55,dataHora:`${hoje()}T09:45:00`},
    {id:'mov-2',sessaoId:'cx-1',tipo:'entrada',categoria:'servico',descricao:'Manicure - Ana Paula',forma:'cartao',valor:40,dataHora:`${hoje()}T10:35:00`},
    {id:'mov-3',sessaoId:'cx-1',tipo:'saida',categoria:'sangria',descricao:'Sangria para cofre',forma:'dinheiro',valor:50,dataHora:`${hoje()}T12:00:00`}
  ]
}
function carregar(){try{return JSON.parse(localStorage.getItem(CHAVE))||structuredClone(iniciais)}catch{return structuredClone(iniciais)}}
function salvar(d){localStorage.setItem(CHAVE,JSON.stringify(d))}
export async function carregarCaixa(salonId='demo-1',data=hoje()){
 if(!supabaseConfigured){const d=carregar();const sessao=d.sessoes.find(x=>x.salonId===salonId&&x.data===data);return {sessao,movimentos:sessao?d.movimentos.filter(x=>x.sessaoId===sessao.id):[]}}
 const {data:sessoes,error:e1}=await supabase.from('cash_sessions').select('*').eq('salon_id',salonId).eq('business_date',data).order('opened_at',{ascending:false}).limit(1)
 if(e1) throw e1; const s=sessoes?.[0]; if(!s)return {sessao:null,movimentos:[]}
 const {data:mov,error:e2}=await supabase.from('cash_movements').select('*').eq('cash_session_id',s.id).order('occurred_at',{ascending:false});if(e2)throw e2
 return {sessao:{id:s.id,salonId:s.salon_id,data:s.business_date,abertoEm:s.opened_at,fechadoEm:s.closed_at||'',saldoInicial:Number(s.opening_balance||0),saldoFinal:Number(s.closing_balance||0),status:s.status,observacoes:s.notes||''},movimentos:(mov||[]).map(x=>({id:x.id,sessaoId:x.cash_session_id,tipo:x.movement_type,categoria:x.category,descricao:x.description,forma:x.payment_method,valor:Number(x.amount||0),dataHora:x.occurred_at}))}
}
export async function abrirCaixa(payload,salonId='demo-1'){
 if(!supabaseConfigured){const d=carregar();if(d.sessoes.some(x=>x.salonId===salonId&&x.status==='aberto'))throw new Error('Já existe um caixa aberto para este salão.');d.sessoes.unshift({id:crypto.randomUUID(),salonId,data:payload.data||hoje(),abertoEm:new Date().toISOString(),fechadoEm:'',saldoInicial:Number(payload.saldoInicial||0),status:'aberto',observacoes:payload.observacoes||''});salvar(d);return}
 const {error}=await supabase.from('cash_sessions').insert({salon_id:salonId,business_date:payload.data||hoje(),opened_at:new Date().toISOString(),opening_balance:Number(payload.saldoInicial||0),status:'open',notes:payload.observacoes||''});if(error)throw error
}
export async function adicionarMovimento(payload,sessaoId){
 if(!sessaoId)throw new Error('Abra o caixa antes de lançar movimentações.')
 if(!supabaseConfigured){const d=carregar();const s=d.sessoes.find(x=>x.id===sessaoId);if(!s||s.status!=='aberto')throw new Error('O caixa está fechado.');d.movimentos.unshift({id:crypto.randomUUID(),sessaoId,tipo:payload.tipo,categoria:payload.categoria,descricao:payload.descricao,forma:payload.forma,valor:Number(payload.valor||0),dataHora:new Date().toISOString()});salvar(d);return}
 const {error}=await supabase.from('cash_movements').insert({cash_session_id:sessaoId,movement_type:payload.tipo,category:payload.categoria,description:payload.descricao,payment_method:payload.forma,amount:Number(payload.valor||0),occurred_at:new Date().toISOString()});if(error)throw error
}
export async function fecharCaixa(sessaoId,saldoInformado,observacoes=''){
 if(!supabaseConfigured){const d=carregar();const s=d.sessoes.find(x=>x.id===sessaoId);if(!s)throw new Error('Caixa não encontrado.');s.status='fechado';s.fechadoEm=new Date().toISOString();s.saldoFinal=Number(saldoInformado||0);s.observacoesFechamento=observacoes;salvar(d);return}
 const {error}=await supabase.from('cash_sessions').update({status:'closed',closed_at:new Date().toISOString(),closing_balance:Number(saldoInformado||0),closing_notes:observacoes}).eq('id',sessaoId);if(error)throw error
}
export async function removerMovimento(id){if(!supabaseConfigured){const d=carregar();d.movimentos=d.movimentos.filter(x=>x.id!==id);salvar(d);return}const {error}=await supabase.from('cash_movements').delete().eq('id',id);if(error)throw error}
