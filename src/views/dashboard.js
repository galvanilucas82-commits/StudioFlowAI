import { salonShell } from './layout.js'
const dinheiro=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v)
export function dashboardView(profile,resumo){
 const nome=profile?.full_name?.split(' ')[0]||'Proprietário'
 const content=`<section class="hero-welcome"><div><span>VISÃO DE HOJE</span><h2>Bom dia, ${nome}! <b>👋</b></h2><p>Seu salão está organizado. Veja os pontos que merecem atenção.</p></div><button class="hero-link" data-nav="agenda">Ver agenda de hoje →</button></section>
 <section class="premium-kpis">
  <article><div class="kpi-icon purple">▣</div><span>Atendimentos hoje</span><strong>${resumo.atendimentos}</strong><small>Agenda do dia</small></article>
  <article><div class="kpi-icon green">$</div><span>Faturamento previsto</span><strong>${dinheiro(resumo.faturamentoPrevisto)}</strong><small>Sem cancelamentos</small></article>
  <article><div class="kpi-icon orange">♙</div><span>Clientes para retornar</span><strong>${resumo.clientesRetorno}</strong><small>Oportunidades de contato</small></article>
  <article><div class="kpi-icon red">□</div><span>Estoque baixo</span><strong>${resumo.estoqueBaixo}</strong><small>Produtos em atenção</small></article>
 </section>
 <section class="dashboard-columns">
  <article class="premium-card health-card"><div class="card-title"><div><span>SAÚDE DO SALÃO</span><h3>Visão rápida da operação</h3></div><button>Ver detalhes</button></div>
   <div class="health-grid"><div><i class="ok">♥</i><b>Agenda</b><small>Saudável</small></div><div><i class="ok">♥</i><b>Caixa</b><small>Saudável</small></div><div><i class="warn">♥</i><b>Estoque</b><small>Atenção</small></div><div><i class="warn">♥</i><b>Clientes</b><small>Atenção</small></div></div>
   <div class="health-score"><span>Sua saúde geral está em <b>78%</b></span><div><i style="width:78%"></i></div></div>
  </article>
  <article class="premium-card ai-card"><div class="card-title"><div><span>ASSISTENTE INTELIGENTE</span><h3>Sugestões para hoje</h3></div><div class="ai-badge">AI</div></div>
   <div class="ai-list"><div><i>1</i><p><b>Preencha horários vagos</b><span>Há oportunidades disponíveis na agenda de hoje.</span></p></div><div><i>2</i><p><b>Recupere clientes</b><span>Entre em contato com clientes atrasados no retorno.</span></p></div><div><i>3</i><p><b>Revise o estoque</b><span>Alguns produtos estão próximos do mínimo.</span></p></div></div>
   <button class="wide-action">Ver todas as sugestões</button>
  </article>
 </section>`
 return salonShell(profile,'painel',{title:'Painel Inicial',subtitle:'Tudo o que você precisa acompanhar, sem complicação.',eyebrow:'RESUMO DO SALÃO',content})
}
