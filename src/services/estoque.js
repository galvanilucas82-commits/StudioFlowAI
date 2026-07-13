import { supabase, supabaseConfigured } from './supabase.js'

const key = id => `studioflow_inventory_${id}`
const seed = () => ({
  produtos:[
    {id:'p1',nome:'Oxidante 30 volumes',sku:'OX30',unidade:'un',custo:18.5,venda:29.9,quantidade:3,minimo:5,ativo:true},
    {id:'p2',nome:'Coloração 7.1',sku:'COL71',unidade:'un',custo:24,venda:39.9,quantidade:12,minimo:4,ativo:true},
    {id:'p3',nome:'Shampoo profissional 1L',sku:'SHA1L',unidade:'un',custo:32,venda:59.9,quantidade:2,minimo:3,ativo:true}
  ],
  movimentos:[]
})
const local = id => JSON.parse(localStorage.getItem(key(id))||'null') || seed()
const save = (id,data) => localStorage.setItem(key(id),JSON.stringify(data))

export async function carregarEstoque(salonId){
  if(!supabaseConfigured) return local(salonId)
  const [{data:produtos,error:e1},{data:movimentos,error:e2}] = await Promise.all([
    supabase.from('stock_products').select('*').eq('salon_id',salonId).order('name'),
    supabase.from('stock_movements').select('*, stock_products(name)').eq('salon_id',salonId).order('created_at',{ascending:false}).limit(100)
  ])
  if(e1) throw e1; if(e2) throw e2
  return {
    produtos:(produtos||[]).map(p=>({id:p.id,nome:p.name,sku:p.sku,unidade:p.unit,custo:p.cost_price,venda:p.sale_price,quantidade:p.quantity,minimo:p.minimum_quantity,ativo:p.active})),
    movimentos:(movimentos||[]).map(m=>({id:m.id,produtoId:m.product_id,produto:m.stock_products?.name,tipo:m.movement_type,quantidade:m.quantity,motivo:m.reason,data:m.created_at}))
  }
}

export async function salvarProduto(payload,salonId){
  const item={...payload,custo:Number(payload.custo||0),venda:Number(payload.venda||0),quantidade:Number(payload.quantidade||0),minimo:Number(payload.minimo||0),ativo:payload.ativo!=='false'}
  if(!supabaseConfigured){const d=local(salonId);const i=d.produtos.find(x=>x.id===payload.id);if(i)Object.assign(i,item);else d.produtos.push({...item,id:crypto.randomUUID()});save(salonId,d);return}
  const db={salon_id:salonId,name:item.nome,sku:item.sku||null,unit:item.unidade||'un',cost_price:item.custo,sale_price:item.venda,quantity:item.quantidade,minimum_quantity:item.minimo,active:item.ativo}
  const q=payload.id?supabase.from('stock_products').update(db).eq('id',payload.id):supabase.from('stock_products').insert(db)
  const {error}=await q;if(error)throw error
}

export async function registrarMovimento(payload,salonId){
  const qtd=Number(payload.quantidade||0); if(qtd<=0) throw new Error('Informe uma quantidade maior que zero.')
  if(!supabaseConfigured){
    const d=local(salonId),p=d.produtos.find(x=>x.id===payload.produtoId);if(!p)throw new Error('Produto não encontrado.')
    const delta=payload.tipo==='in'?qtd:payload.tipo==='out'?-qtd:qtd-Number(p.quantidade||0)
    if(Number(p.quantidade||0)+delta<0) throw new Error('Estoque insuficiente para esta saída.')
    p.quantidade=Number(p.quantidade||0)+delta
    d.movimentos.unshift({id:crypto.randomUUID(),produtoId:p.id,produto:p.nome,tipo:payload.tipo,quantidade:qtd,motivo:payload.motivo||'',data:new Date().toISOString()})
    save(salonId,d);return
  }
  const {data:p,error:e}=await supabase.from('stock_products').select('quantity').eq('id',payload.produtoId).single();if(e)throw e
  const atual=Number(p.quantity||0); const novo=payload.tipo==='in'?atual+qtd:payload.tipo==='out'?atual-qtd:qtd
  if(novo<0)throw new Error('Estoque insuficiente para esta saída.')
  const {error:e1}=await supabase.from('stock_products').update({quantity:novo}).eq('id',payload.produtoId);if(e1)throw e1
  const {error:e2}=await supabase.from('stock_movements').insert({salon_id:salonId,product_id:payload.produtoId,movement_type:payload.tipo,quantity:qtd,reason:payload.motivo||null});if(e2)throw e2
}

export async function removerProduto(id,salonId){
  if(!supabaseConfigured){const d=local(salonId);d.produtos=d.produtos.filter(x=>x.id!==id);d.movimentos=d.movimentos.filter(x=>x.produtoId!==id);save(salonId,d);return}
  const {error}=await supabase.from('stock_products').delete().eq('id',id);if(error)throw error
}
