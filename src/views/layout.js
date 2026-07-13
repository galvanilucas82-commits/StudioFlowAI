const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))
const ITEMS=[
 ['painel','⌂','Painel Inicial'],['agenda','▣','Agenda'],['clientes','♙','Clientes'],['cliente360','✦','Cliente 360°'],
 ['profissionais','♜','Profissionais'],['servicos','✂','Serviços'],['caixa','▤','Caixa'],['financeiro','◫','Financeiro'],
 ['comissoes','◇','Comissões'],['estoque','□','Estoque'],['fidelidade','♡','Fidelidade'],['assistente','✧','Assistente'],
 ['relatorios','▥','Relatórios'],['marketing','◉','Marketing']
]
export function salonShell(profile,active,{title,subtitle,eyebrow='STUDIOFLOW AI',actions='',content='',searchPlaceholder='Pesquisar clientes, agenda e serviços...'}){
 const salon=profile?.salons?.trade_name||profile?.salons?.name||'StudioFlow Demonstração'
 const user=profile?.full_name||'Proprietário'
 const mods=new Set(profile?.enabled_modules||profile?.salons?.enabled_modules||[]);mods.add('painel')
 const menu=ITEMS.filter(([id])=>mods.has(id)).map(([id,icon,label])=>`<button data-nav="${id}" class="premium-nav ${active===id?'active':''}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`).join('')
 return `<div class="premium-shell">
 <aside class="premium-sidebar">
  <div class="premium-brand"><span class="brand-mark">S</span><div><b>StudioFlow <em>AI</em></b><small>${esc(salon)}</small></div></div>
  <nav class="premium-menu">${menu}</nav>
  <div class="sidebar-user"><span>${esc(user).slice(0,1).toUpperCase()}</span><div><b>${esc(user)}</b><small>Administrador</small></div><button id="logout" title="Sair">↪</button></div>
 </aside>
 <main class="premium-main">
  <header class="premium-header">
   <div class="global-search"><span>⌕</span><input id="globalSearch" placeholder="${esc(searchPlaceholder)}"></div>
   <div class="header-tools"><button class="quick ghost" data-nav="clientes">+ Cliente</button><button class="quick primary" data-nav="agenda">+ Agendamento</button><button class="notify">♢<i></i></button></div>
  </header>
  <div class="premium-page">
   <section class="page-heading"><div><span class="page-eyebrow">${esc(eyebrow)}</span><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="page-actions">${actions}</div></section>
   ${content}
  </div>
 </main>
 </div><div id="modalRoot"></div>`
}
