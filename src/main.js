import './styles.css'
import { loginView } from './views/login.js'
import { dashboardView } from './views/dashboard.js'
import { masterView, salonModal, moduleModal } from './views/master.js'
import { cadastrosView, cadastroModal } from './views/cadastros.js'
import { agendaView, agendaModal } from './views/agenda.js'
import { caixaView, abrirCaixaModal, movimentoModal, fecharCaixaModal } from './views/caixa.js'
import { financeiroView, financeiroModal } from './views/financeiro.js'
import { comissoesView, regraModal, metaModal, producaoModal } from './views/comissoes.js'
import { estoqueView, produtoModal, movimentoModal as estoqueMovimentoModal } from './views/estoque.js'
import { cliente360View, perfil360Modal, historicoModal } from './views/cliente360.js'
import { signIn, signOut, getSession, getProfile } from './services/auth.js'
import { carregarResumo, dadosDemonstracao } from './services/dashboard.js'
import { listarDadosMaster, salvarSalao, alterarStatusSalao, salvarModulo, obterSalaoDemo } from './services/master.js'
import { listarCadastros, salvarCliente, salvarProfissional, salvarServico, removerCadastro } from './services/cadastros.js'
import { listarAgenda, salvarAgendamento, removerAgendamento, mudarStatus, calcularFim } from './services/agenda.js'
import { supabaseConfigured } from './services/supabase.js'
import { carregarCaixa, abrirCaixa, adicionarMovimento, fecharCaixa, removerMovimento } from './services/caixa.js'
import { listarFinanceiro, salvarLancamento, alternarBaixa, removerLancamento } from './services/financeiro.js'
import { carregarComissoes, salvarRegra, salvarMeta, salvarProducao, removerComissao } from './services/comissoes.js'
import { carregarEstoque, salvarProduto, registrarMovimento, removerProduto } from './services/estoque.js'
import { carregarCliente360, salvarPerfil360, salvarHistoricoVisual, removerHistoricoVisual } from './services/cliente360.js'

const app = document.querySelector('#app')
let masterData = null
let cadastrosData = null
let currentProfile = null
let currentSection = 'painel'
let agendaData = []
let agendaDate = new Date().toISOString().slice(0,10)
let caixaDate = new Date().toISOString().slice(0,10)
let caixaData = null
let financeiroMes = new Date().toISOString().slice(0,7)
let financeiroData = []
let comissoesMes = new Date().toISOString().slice(0,7)
let comissoesData = null
let estoqueData = null
let cliente360Data = null
let cliente360Id = null
const demoMaster = () => localStorage.getItem('studioflow_demo_role') !== 'salon'
const demoSalonId = () => localStorage.getItem('studioflow_demo_salon_id') || 'demo-1'
const moduloLiberado = id => { const mods=currentProfile?.enabled_modules||currentProfile?.salons?.enabled_modules||[]; return id==='painel'||mods.includes(id) }

async function render() {
  const session = await getSession()
  if (!session && supabaseConfigured) { app.innerHTML = loginView(); bindLogin(); return }
  if (!supabaseConfigured && demoMaster()) { await renderMaster(); return }
  try {
    currentProfile = session ? await getProfile(session.user.id) : (()=>{const s=obterSalaoDemo(demoSalonId());return { full_name:s.responsavel||'Demonstração', role:'owner', salon_id:s.id, enabled_modules:s.modulos, salons:{ name:s.nome, enabled_modules:s.modulos } }})()
    if (currentProfile.role === 'master') { await renderMaster(); return }
    if (!moduloLiberado(currentSection)) currentSection='painel'
    if (['clientes','profissionais','servicos'].includes(currentSection)) { await renderCadastros(currentSection); return }
    if (currentSection === 'agenda') { await renderAgenda(); return }
    if (currentSection === 'caixa') { await renderCaixa(); return }
    if (currentSection === 'financeiro') { await renderFinanceiro(); return }
    if (currentSection === 'comissoes') { await renderComissoes(); return }
    if (currentSection === 'estoque') { await renderEstoque(); return }
    if (currentSection === 'cliente360' || currentSection === 'historico') { await renderCliente360(); return }
    const resumo = currentProfile.salon_id ? await carregarResumo(currentProfile.salon_id) : dadosDemonstracao()
    app.innerHTML = dashboardView(currentProfile, resumo); bindSalonNavigation(); bindLogout()
  } catch (error) {
    console.error(error)
    const s=obterSalaoDemo(demoSalonId());currentProfile={full_name:session?.user?.email||s.responsavel||'Demonstração',salon_id:s.id,enabled_modules:s.modulos,salons:{name:s.nome,enabled_modules:s.modulos}}
    app.innerHTML = dashboardView(currentProfile,dadosDemonstracao()); bindSalonNavigation(); bindLogout()
  }
}

async function renderMaster() { masterData = await listarDadosMaster(); app.innerHTML = masterView(masterData); bindMaster(); bindLogout() }
async function renderCadastros(aba){ currentSection=aba; cadastrosData=await listarCadastros(currentProfile?.salon_id||'demo-1'); app.innerHTML=cadastrosView(currentProfile,cadastrosData,aba); bindCadastros(aba); bindSalonNavigation(); bindLogout() }
async function renderAgenda(){ currentSection='agenda'; const salonId=currentProfile?.salon_id||'demo-1'; cadastrosData=await listarCadastros(salonId); agendaData=await listarAgenda(salonId,agendaDate); app.innerHTML=agendaView(currentProfile,cadastrosData,agendaData,agendaDate); bindAgenda(); bindSalonNavigation(); bindLogout() }
async function renderCaixa(){ currentSection='caixa'; const salonId=currentProfile?.salon_id||'demo-1'; caixaData=await carregarCaixa(salonId,caixaDate); app.innerHTML=caixaView(currentProfile,caixaData,caixaDate); bindCaixa(); bindSalonNavigation(); bindLogout() }
async function renderFinanceiro(){ currentSection='financeiro'; financeiroData=await listarFinanceiro(currentProfile?.salon_id||'demo-1',financeiroMes); app.innerHTML=financeiroView(currentProfile,financeiroData,financeiroMes); bindFinanceiro(); bindSalonNavigation(); bindLogout() }
async function renderComissoes(){ currentSection='comissoes'; const salonId=currentProfile?.salon_id||'demo-1'; cadastrosData=await listarCadastros(salonId); comissoesData=await carregarComissoes(salonId,comissoesMes); app.innerHTML=comissoesView(currentProfile,comissoesData,comissoesMes,cadastrosData); bindComissoes(); bindSalonNavigation(); bindLogout() }
async function renderEstoque(){ currentSection='estoque'; const salonId=currentProfile?.salon_id||'demo-1'; estoqueData=await carregarEstoque(salonId); app.innerHTML=estoqueView(currentProfile,estoqueData); bindEstoque(); bindSalonNavigation(); bindLogout() }
async function renderCliente360(){ currentSection='cliente360'; const salonId=currentProfile?.salon_id||'demo-1'; cadastrosData=await listarCadastros(salonId); cliente360Id=cliente360Id||cadastrosData.clientes[0]?.id; cliente360Data=cliente360Id?await carregarCliente360(salonId,cliente360Id):{perfil:{},historicos:[]}; app.innerHTML=cliente360View(currentProfile,cadastrosData.clientes,cliente360Id,cliente360Data); bindCliente360(); bindSalonNavigation(); bindLogout() }


function fileToDataUrl(file){return new Promise((resolve,reject)=>{if(!file)return resolve('');const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
function bindCliente360(){
 document.querySelector('#cliente360Select')?.addEventListener('change',async e=>{cliente360Id=e.target.value;await renderCliente360()})
 document.querySelector('#editProfile360')?.addEventListener('click',()=>{const c=cadastrosData.clientes.find(x=>x.id===cliente360Id);abrirModal(perfil360Modal(c,cliente360Data.perfil));document.querySelector('#profile360Form')?.addEventListener('submit',async e=>{e.preventDefault();await salvarPerfil360(Object.fromEntries(new FormData(e.currentTarget)),currentProfile?.salon_id||'demo-1',cliente360Id);document.querySelector('#modalRoot').innerHTML='';await renderCliente360()})})
 document.querySelector('#newHistory360')?.addEventListener('click',()=>{abrirModal(historicoModal());bindHistoryForm()})
 document.querySelectorAll('[data-edit-history]').forEach(b=>b.addEventListener('click',()=>{const item=cliente360Data.historicos.find(x=>x.id===b.dataset.editHistory);abrirModal(historicoModal(item));bindHistoryForm()}))
 document.querySelectorAll('[data-delete-history]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Excluir este registro do histórico visual?')){await removerHistoricoVisual(b.dataset.deleteHistory);await renderCliente360()}}))
}
function bindHistoryForm(){document.querySelector('#history360Form')?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const d=Object.fromEntries(fd);const before=await fileToDataUrl(document.querySelector('#beforeFile')?.files?.[0]);const after=await fileToDataUrl(document.querySelector('#afterFile')?.files?.[0]);if(before)d.antes=before;if(after)d.depois=after;await salvarHistoricoVisual(d,currentProfile?.salon_id||'demo-1',cliente360Id);document.querySelector('#modalRoot').innerHTML='';await renderCliente360()})}

function bindLogin() {
  document.querySelector('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const box = document.querySelector('#loginError'); box.classList.add('hidden')
    try { await signIn(document.querySelector('#email').value, document.querySelector('#password').value); await render() }
    catch(error) { box.textContent = error.message; box.classList.remove('hidden') }
  })
}
function bindSalonNavigation(){
 document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',async()=>{currentSection=b.dataset.nav;await render()}))
 const global=document.querySelector('#globalSearch')
 global?.addEventListener('keydown',async e=>{if(e.key!=='Enter'||!e.currentTarget.value.trim())return;const term=e.currentTarget.value.trim();currentSection='clientes';await renderCadastros('clientes');const field=document.querySelector('#recordSearch');if(field){field.value=term;field.dispatchEvent(new Event('input'))}})
}
function bindLogout() { document.querySelector('#logout')?.addEventListener('click', async()=>{ localStorage.removeItem('studioflow_demo_role'); currentSection='painel'; await signOut(); if(!supabaseConfigured){localStorage.setItem('studioflow_demo_role','master')} await render() }) }
function abrirModal(html) { document.querySelector('#modalRoot').innerHTML = html; document.querySelectorAll('.close-modal').forEach(b=>b.addEventListener('click',()=>document.querySelector('#modalRoot').innerHTML='')) }

function bindMaster() {
  document.querySelector('#newSalon')?.addEventListener('click',()=>{ abrirModal(salonModal({},masterData.modulos)); bindSalonForm() })
  document.querySelectorAll('[data-edit-salon]').forEach(b=>b.addEventListener('click',()=>{const salao=masterData.saloes.find(s=>s.id===b.dataset.editSalon); abrirModal(salonModal(salao,masterData.modulos)); bindSalonForm()}))
  document.querySelectorAll('[data-toggle-salon]').forEach(b=>b.addEventListener('click',async()=>{await alterarStatusSalao(b.dataset.toggleSalon,b.dataset.current==='suspended'?'active':'suspended');await renderMaster()}))
  document.querySelectorAll('[data-enter-salon]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('studioflow_demo_role','salon');localStorage.setItem('studioflow_demo_salon_id',b.dataset.enterSalon);currentSection='painel';render()}))
  document.querySelector('#newModule')?.addEventListener('click',()=>{abrirModal(moduleModal());bindModuleForm()})
  document.querySelectorAll('[data-edit-module]').forEach(b=>b.addEventListener('click',()=>{const modulo=masterData.modulos.find(m=>m.id===b.dataset.editModule);abrirModal(moduleModal(modulo));bindModuleForm()}))
  document.querySelector('#salonSearch')?.addEventListener('input',e=>{const termo=e.target.value.toLowerCase();document.querySelectorAll('#salonsBody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(termo)?'':'none')})
}

function bindAgenda(){
  const mover=async dias=>{const d=new Date(`${agendaDate}T12:00:00`);d.setDate(d.getDate()+dias);agendaDate=d.toISOString().slice(0,10);await renderAgenda()}
  document.querySelector('#newAppointment')?.addEventListener('click',()=>{abrirModal(agendaModal(cadastrosData,{},agendaDate));bindAgendaForm()})
  document.querySelector('#agendaDate')?.addEventListener('change',async e=>{agendaDate=e.target.value;await renderAgenda()})
  document.querySelector('#prevDay')?.addEventListener('click',()=>mover(-1));document.querySelector('#nextDay')?.addEventListener('click',()=>mover(1))
  document.querySelector('#todayBtn')?.addEventListener('click',async()=>{agendaDate=new Date().toISOString().slice(0,10);await renderAgenda()})
  document.querySelectorAll('[data-edit-agenda]').forEach(b=>b.addEventListener('click',()=>{const item=agendaData.find(x=>x.id===b.dataset.editAgenda);const serv=cadastrosData.servicos.find(x=>x.id===item.servicoId);abrirModal(agendaModal(cadastrosData,{...item,duracao:serv?.duracao||30},agendaDate));bindAgendaForm()}))
  document.querySelectorAll('[data-delete-agenda]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja excluir este agendamento?')){await removerAgendamento(b.dataset.deleteAgenda);await renderAgenda()}}))
  document.querySelectorAll('[data-status-id]').forEach(s=>s.addEventListener('change',async()=>{await mudarStatus(s.dataset.statusId,s.value);await renderAgenda()}))
}
function bindAgendaForm(){
  const select=document.querySelector('#serviceSelect'),dur=document.querySelector('#durationField'),val=document.querySelector('#valueField')
  select?.addEventListener('change',()=>{const o=select.selectedOptions[0];if(o?.dataset.duration)dur.value=o.dataset.duration;if(o?.dataset.value)val.value=o.dataset.value})
  document.querySelector('#agendaForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const box=document.querySelector('#agendaError');box.classList.add('hidden');try{d.fim=calcularFim(d.inicio,d.duracao);await salvarAgendamento(d,currentProfile?.salon_id||'demo-1',agendaData);agendaDate=d.data;document.querySelector('#modalRoot').innerHTML='';await renderAgenda()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})
}





function bindEstoque(){
  const salonId=currentProfile?.salon_id||'demo-1'
  document.querySelector('#newStockProduct')?.addEventListener('click',()=>{abrirModal(produtoModal());bindStockProductForm(salonId)})
  document.querySelector('#newStockMovement')?.addEventListener('click',()=>{abrirModal(estoqueMovimentoModal(estoqueData.produtos));bindStockMovementForm(salonId)})
  document.querySelectorAll('[data-stock-edit]').forEach(b=>b.addEventListener('click',()=>{abrirModal(produtoModal(estoqueData.produtos.find(x=>x.id===b.dataset.stockEdit)));bindStockProductForm(salonId)}))
  document.querySelectorAll('[data-stock-move]').forEach(b=>b.addEventListener('click',()=>{abrirModal(estoqueMovimentoModal(estoqueData.produtos,b.dataset.stockMove));bindStockMovementForm(salonId)}))
  document.querySelectorAll('[data-stock-delete]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja excluir este produto e seu histórico?')){await removerProduto(b.dataset.stockDelete,salonId);await renderEstoque()}}))
  document.querySelector('#stockSearch')?.addEventListener('input',e=>{const t=e.target.value.toLowerCase();document.querySelectorAll('#stockBody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(t)?'':'none')})
}
function bindStockProductForm(salonId){document.querySelector('#stockProductForm')?.addEventListener('submit',async e=>{e.preventDefault();const box=document.querySelector('#stockError');try{await salvarProduto(Object.fromEntries(new FormData(e.currentTarget)),salonId);document.querySelector('#modalRoot').innerHTML='';await renderEstoque()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})}
function bindStockMovementForm(salonId){document.querySelector('#stockMovementForm')?.addEventListener('submit',async e=>{e.preventDefault();const box=document.querySelector('#stockError');try{await registrarMovimento(Object.fromEntries(new FormData(e.currentTarget)),salonId);document.querySelector('#modalRoot').innerHTML='';await renderEstoque()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})}

function bindComissoes(){
  const salonId=currentProfile?.salon_id||'demo-1'
  document.querySelector('#commissionMonth')?.addEventListener('change',async e=>{comissoesMes=e.target.value;await renderComissoes()})
  document.querySelector('#newRule')?.addEventListener('click',()=>{abrirModal(regraModal(cadastrosData));bindRuleForm(salonId)})
  document.querySelector('#newGoal')?.addEventListener('click',()=>{abrirModal(metaModal(cadastrosData,comissoesMes));bindGoalForm(salonId)})
  document.querySelector('#newProduction')?.addEventListener('click',()=>{abrirModal(producaoModal(cadastrosData));bindProductionForm(salonId)})
  document.querySelectorAll('[data-delete-commission]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja excluir este registro?')){await removerComissao(b.dataset.deleteCommission,b.dataset.id,salonId);await renderComissoes()}}))
}
function syncSelectName(selectId,inputId){const s=document.querySelector(selectId),i=document.querySelector(inputId);const fn=()=>{if(i)i.value=s?.selectedOptions?.[0]?.dataset?.name||''};s?.addEventListener('change',fn);fn()}
function bindRuleForm(salonId){syncSelectName('#ruleProfessional','#ruleProfessionalName');syncSelectName('#ruleService','#ruleServiceName');document.querySelector('#ruleForm')?.addEventListener('submit',async e=>{e.preventDefault();await salvarRegra(Object.fromEntries(new FormData(e.currentTarget)),salonId);document.querySelector('#modalRoot').innerHTML='';await renderComissoes()})}
function bindGoalForm(salonId){syncSelectName('#goalProfessional','#goalProfessionalName');document.querySelector('#goalForm')?.addEventListener('submit',async e=>{e.preventDefault();await salvarMeta(Object.fromEntries(new FormData(e.currentTarget)),salonId);document.querySelector('#modalRoot').innerHTML='';await renderComissoes()})}
function bindProductionForm(salonId){syncSelectName('#prodProfessional','#prodProfessionalName');syncSelectName('#prodService','#prodServiceName');document.querySelector('#prodService')?.addEventListener('change',e=>{const o=e.target.selectedOptions[0];const v=document.querySelector('input[name="valor"]');if(v&&o?.dataset?.value)v.value=o.dataset.value});document.querySelector('#productionForm')?.addEventListener('submit',async e=>{e.preventDefault();await salvarProducao(Object.fromEntries(new FormData(e.currentTarget)),salonId);document.querySelector('#modalRoot').innerHTML='';comissoesMes=e.currentTarget.querySelector('[name="data"]').value.slice(0,7);await renderComissoes()})}

function bindFinanceiro(){
  document.querySelector('#financeMonth')?.addEventListener('change',async e=>{financeiroMes=e.target.value;await renderFinanceiro()})
  document.querySelector('#newFinance')?.addEventListener('click',()=>{abrirModal(financeiroModal());bindFinanceForm()})
  document.querySelectorAll('[data-edit-fin]').forEach(b=>b.addEventListener('click',()=>{abrirModal(financeiroModal(financeiroData.find(x=>x.id===b.dataset.editFin)));bindFinanceForm()}))
  document.querySelectorAll('[data-toggle-fin]').forEach(b=>b.addEventListener('click',async()=>{await alternarBaixa(b.dataset.toggleFin,b.dataset.status);await renderFinanceiro()}))
  document.querySelectorAll('[data-delete-fin]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja excluir este lançamento?')){await removerLancamento(b.dataset.deleteFin);await renderFinanceiro()}}))
}
function bindFinanceForm(){document.querySelector('#financeForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const box=document.querySelector('#financeError');try{await salvarLancamento(d,currentProfile?.salon_id||'demo-1');financeiroMes=d.vencimento.slice(0,7);document.querySelector('#modalRoot').innerHTML='';await renderFinanceiro()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})}

function bindCaixa(){
  document.querySelector('#cashDate')?.addEventListener('change',async e=>{caixaDate=e.target.value;await renderCaixa()})
  document.querySelector('#openCash')?.addEventListener('click',()=>{abrirModal(abrirCaixaModal(caixaDate));document.querySelector('#openCashForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const box=document.querySelector('#cashError');try{await abrirCaixa(d,currentProfile?.salon_id||'demo-1');document.querySelector('#modalRoot').innerHTML='';await renderCaixa()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})})
  document.querySelector('#newMovement')?.addEventListener('click',()=>{abrirModal(movimentoModal());document.querySelector('#movementForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const box=document.querySelector('#cashError');try{await adicionarMovimento(d,caixaData?.sessao?.id);document.querySelector('#modalRoot').innerHTML='';await renderCaixa()}catch(error){box.textContent=error.message;box.classList.remove('hidden')}})})
  document.querySelector('#closeCash')?.addEventListener('click',()=>{const m=caixaData.movimentos||[];const entradas=m.filter(x=>x.tipo==='entrada').reduce((a,x)=>a+Number(x.valor||0),0);const saidas=m.filter(x=>x.tipo==='saida').reduce((a,x)=>a+Number(x.valor||0),0);const esperado=Number(caixaData.sessao?.saldoInicial||0)+entradas-saidas;abrirModal(fecharCaixaModal(esperado));document.querySelector('#closeCashForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));await fecharCaixa(caixaData.sessao.id,d.saldoInformado,d.observacoes);document.querySelector('#modalRoot').innerHTML='';await renderCaixa()})})
  document.querySelectorAll('[data-delete-mov]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja excluir esta movimentação?')){await removerMovimento(b.dataset.deleteMov);await renderCaixa()}}))
}

function bindCadastros(tipo){
  document.querySelector('#newRecord')?.addEventListener('click',()=>{abrirModal(cadastroModal(tipo));bindRecordForm(tipo)})
  document.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{const item=cadastrosData[tipo].find(x=>x.id===b.dataset.edit);abrirModal(cadastroModal(tipo,item));bindRecordForm(tipo)}))
  document.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('Deseja realmente excluir este registro?')){await removerCadastro(tipo,b.dataset.delete);await renderCadastros(tipo)}}))
  document.querySelectorAll('[data-open-360]').forEach(b=>b.addEventListener('click',async()=>{cliente360Id=b.dataset.open360;currentSection='cliente360';await render()}))
  document.querySelector('#recordSearch')?.addEventListener('input',e=>{const termo=e.target.value.toLowerCase();document.querySelectorAll('#recordsBody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(termo)?'':'none')})
}
function bindRecordForm(tipo){document.querySelector('#recordForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const fn={clientes:salvarCliente,profissionais:salvarProfissional,servicos:salvarServico}[tipo];await fn(d,currentProfile?.salon_id||'demo-1');document.querySelector('#modalRoot').innerHTML='';await renderCadastros(tipo)})}
function bindSalonForm(){
  const form=document.querySelector('#salonForm'); const atualizar=()=>{let total=0;form?.querySelectorAll('input[name=\"modulos\"]:checked').forEach(c=>{const m=masterData.modulos.find(x=>x.id===c.value);total+=Number(m?.valor||0)});const box=document.querySelector('#suggestedTotal');if(box)box.textContent=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(total)};
  form?.querySelectorAll('input[name=\"modulos\"]').forEach(c=>c.addEventListener('change',atualizar));atualizar();
  form?.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const d=Object.fromEntries(fd);d.modulos=fd.getAll('modulos');await salvarSalao(d);document.querySelector('#modalRoot').innerHTML='';await renderMaster()})
}
function bindModuleForm(){document.querySelector('#moduleForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));await salvarModulo(d);document.querySelector('#modalRoot').innerHTML='';await renderMaster()})}

if(!supabaseConfigured && !localStorage.getItem('studioflow_demo_role')) localStorage.setItem('studioflow_demo_role','master')
render()
