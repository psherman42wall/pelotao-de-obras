// URLs das suas duas APIs (Batalhão e Vila Militar)
const URL_API_BATALHAO = "https://script.google.com/macros/s/AKfycbyx93YJ6wk0x4-jJ_xNySFdwAqC2lQ9abBmATFFNB1ecnvkKXcdFhtoFSHTTvPjInln/exec";
const URL_API_VILA = "https://script.google.com/macros/s/AKfycbxYxf98kH0LYkqb5s8DuelN5YKNTIgyxJDpz_UdYNKVsHoYlBigISNvbF0tOgbbRBo-Ug/exec";

let usuarioLogado = JSON.parse(localStorage.getItem('po_usuario')) || null;
let cadastrosPendentes = JSON.parse(localStorage.getItem('po_cadastros')) || [];
let relatoriosDiarios = JSON.parse(localStorage.getItem('po_relatorios')) || [];
let livroCautelas = JSON.parse(localStorage.getItem('po_cautelas')) || [];

let listaEmpenhos = JSON.parse(localStorage.getItem('po_empenhos')) || [];
let listaConsumo = JSON.parse(localStorage.getItem('po_consumo')) || [];
let listaPermanentes = JSON.parse(localStorage.getItem('po_permanentes')) || [];

let statusMissoes = JSON.parse(localStorage.getItem('po_status_missoes')) || {}; 
let painelPrioridades = JSON.parse(localStorage.getItem('po_prioridades')) || []; 
let solicitacoesEdicao = JSON.parse(localStorage.getItem('po_solicitacoes_edicao')) || [];
let tiragemFaltas = JSON.parse(localStorage.getItem('po_tiragem_faltas')) || {}; 

let listaGlobalMissoes = [];
let especialidadeAtual = 'todos';

const EFETIVO_PELOTAO = [
    "Sgt Paulo Sérgio",
    "Cb Do Nascimento", "Cb Manoel", "Cb Santos Barbosa", "Cb Gabriel", "Cb Beserra", "Cb Anthony", "Cb Lima Silva",
    "Sd Farias", "Sd França", "Sd Lima", "Sd Augusto", "Sd Grecco", "Sd Carlos", "Sd Linyck", "Sd Neres", "Sd Barbalho", "Sd Assis", "Sd Matheus Ferreira", "Sd Neto",
    "Al Gonçalves", "Al Maia", "Al Dornelas"
];

function mudarAba(abaId) {
    const secoes = document.querySelectorAll('main > section');
    secoes.forEach(secao => secao.classList.add('hidden'));
    const abaAtiva = document.getElementById(`aba-${abaId}`);
    if (abaAtiva) {
        abaAtiva.classList.remove('hidden');
        if (abaId === 'principal') { carregarMissoes(); carregarInformeDiarioPrincipal(); carregarQuadroPrioridades(); }
        if (abaId === 'missoes') carregarMissoes();
        if (abaId === 'finalizadas') renderizarMissoesFinalizadas();
        if (abaId === 'diario') iniciarCalendarioDiario();
        if (abaId === 'materiais') { carregarLivroCautelas(); carregarEmpenhos(); carregarConsumo(); carregarPermanentes(); }
        if (abaId === 'adm') { carregarPainelAdm(); iniciarTiragemFalta(); }
    }
}

function mudarSubAbaMateriais(sub) {
    ['cautela', 'empenhos', 'consumo', 'permanentes'].forEach(s => {
        let conteudo = document.getElementById(`subconteudo-${s}`);
        let botao = document.getElementById(`subtab-${s}`);
        if (conteudo) conteudo.classList.add('hidden');
        if (botao) botao.className = "bg-gray-200 text-gray-700 px-4 py-2 rounded text-xs font-bold hover:bg-gray-300";
    });
    document.getElementById(`subconteudo-${sub}`).classList.remove('hidden');
    document.getElementById(`subtab-${sub}`).className = "bg-gray-800 text-white px-4 py-2 rounded text-xs font-bold shadow";
}

function atualizarTopoLogin() {
    let area = document.getElementById('area-login-topo');
    let menuAdm = document.getElementById('menu-aba-adm');
    let badgePend = document.getElementById('contador-pendencias-adm');
    if (!area) return;

    let totalPend = cadastrosPendentes.filter(m => m.status === 'pendente').length + solicitacoesEdicao.length;
    if(badgePend) badgePend.innerText = totalPend;

    if (usuarioLogado) {
        area.innerHTML = `
            <div class="flex items-center space-x-2">
                <span class="text-xs text-amber-300 font-semibold">👤 ${usuarioLogado.nome}</span>
                <button onclick="fazerLogout()" class="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">Sair</button>
            </div>
        `;
        if (usuarioLogado.perfil === 'admin' && menuAdm) menuAdm.classList.remove('hidden');
        else if (menuAdm) menuAdm.classList.add('hidden');
    } else {
        area.innerHTML = `
            <button onclick="abrirModalLogin()" class="bg-amber-500 text-white px-3 py-1.5 rounded text-xs font-bold shadow">🔑 Entrar</button>
            <button onclick="abrirModalCadastroMilitar()" class="bg-gray-700 text-white px-3 py-1.5 rounded text-xs font-bold shadow">📝 Cadastre-se</button>
        `;
        if (menuAdm) menuAdm.classList.add('hidden');
    }
}

function abrirModalLogin() {
    let modalHtml = `
        <div id="modal-login" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-sm w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-login').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="text-lg font-bold text-gray-800">Entrar no Sistema</h3>
                <input type="text" id="login-nome" placeholder="Nome / Posto de Guerra" class="w-full p-2 border rounded text-sm"/>
                <input type="password" id="login-senha" placeholder="Senha" class="w-full p-2 border rounded text-sm"/>
                <label class="flex items-center space-x-2 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" id="login-manter" class="rounded text-amber-600"/>
                    <span>Manter-me conectado</span>
                </label>
                <button onclick="executarLogin()" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Entrar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function executarLogin() {
    let nome = document.getElementById('login-nome').value.trim();
    let senha = document.getElementById('login-senha').value.trim();
    let manter = document.getElementById('login-manter').checked;

    if (senha === "vamosflamengo") {
        usuarioLogado = { perfil: "admin", nome: nome || "Sgt Paulo Sérgio" };
        if (manter) localStorage.setItem('po_usuario', JSON.stringify(usuarioLogado));
        document.getElementById('modal-login').remove();
        atualizarTopoLogin();
        alert("Acesso liberado como ADM!");
        mudarAba('principal');
        return;
    }

    let militar = cadastrosPendentes.find(m => m.nome.toLowerCase() === nome.toLowerCase() && m.senha === senha && m.status === "aprovado");
    if (militar) {
        usuarioLogado = { perfil: militar.perfil, nome: `${militar.posto} ${militar.nome}` };
        if (manter) localStorage.setItem('po_usuario', JSON.stringify(usuarioLogado));
        document.getElementById('modal-login').remove();
        atualizarTopoLogin();
        alert(`Bem-vindo, ${usuarioLogado.nome}!`);
        mudarAba('principal');
        return;
    }
    alert("❌ Senha incorreta ou cadastro pendente.");
}

function fazerLogout() {
    usuarioLogado = null;
    localStorage.removeItem('po_usuario');
    atualizarTopoLogin();
    alert("Você saiu.");
    mudarAba('principal');
}

function abrirModalCadastroMilitar() {
    let modalHtml = `
        <div id="modal-cad-mil" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-sm w-full p-6 shadow-xl space-y-4 border-t-4 border-gray-800 relative">
                <button onclick="document.getElementById('modal-cad-mil').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="text-lg font-bold">Solicitar Acesso</h3>
                <select id="cad-posto" class="w-full p-2 border rounded text-sm"><option>Cabo</option><option>Soldado</option><option>Aluno</option></select>
                <input type="text" id="cad-nome" placeholder="Nome de Guerra" class="w-full p-2 border rounded text-sm"/>
                <input type="password" id="cad-senha" placeholder="Senha" class="w-full p-2 border rounded text-sm"/>
                <button onclick="salvarCadastro()" class="bg-gray-800 text-white px-4 py-2 rounded text-xs font-bold w-full">Enviar Pedido</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function salvarCadastro() {
    let posto = document.getElementById('cad-posto').value;
    let nome = document.getElementById('cad-nome').value.trim();
    let senha = document.getElementById('cad-senha').value.trim();
    if (!nome || !senha) { alert("Preencha tudo."); return; }
    cadastrosPendentes.push({ id: Date.now(), posto, nome, senha, perfil: "soldado", status: "pendente" });
    localStorage.setItem('po_cadastros', JSON.stringify(cadastrosPendentes));
    alert("Enviado!");
    document.getElementById('modal-cad-mil').remove();
}

function solicitarAlteracaoAoAdm(tipo, dadosNovos, descricaoAcao) {
    if (!usuarioLogado) { alert("Faça login para realizar ações."); abrirModalLogin(); return; }
    if (usuarioLogado.perfil === 'admin') {
        executarAcaoDireta(tipo, dadosNovos);
        alert("Ação realizada com sucesso!");
        return;
    }
    solicitacoesEdicao.push({ id: Date.now(), militar: usuarioLogado.nome, descricao: descricaoAcao, tipo: tipo, dados: dadosNovos, data: new Date().toLocaleDateString('pt-BR') });
    localStorage.setItem('po_solicitacoes_edicao', JSON.stringify(solicitacoesEdicao));
    atualizarTopoLogin();
    alert("📝 Solicitação enviada para aprovação do Sgt Paulo Sérgio (ADM).");
}

function carregarPainelAdm() {
    let containerAdm = document.getElementById('tabela-solicitacoes-adm');
    let containerEdicao = document.getElementById('tabela-solicitacoes-edicao');
    if (!containerAdm) return;

    if (!usuarioLogado || usuarioLogado.perfil !== 'admin') {
        containerAdm.innerHTML = '<p class="text-red-500 text-sm">Restrito ao ADM.</p>';
        return;
    }

    let pendentes = cadastrosPendentes.filter(m => m.status === "pendente");
    containerAdm.innerHTML = pendentes.length === 0 ? '<p class="text-gray-500 text-sm">Nenhuma solicitação de acesso.</p>' : pendentes.map(m => `
        <div class="flex justify-between items-center bg-gray-50 p-3 rounded border">
            <span>${m.posto} ${m.nome}</span>
            <div class="space-x-2">
                <button onclick="aprovarCadastro(${m.id}, 'cabo')" class="bg-blue-600 text-white px-2 py-1 rounded text-xs">Cabo</button>
                <button onclick="aprovarCadastro(${m.id}, 'soldado')" class="bg-green-600 text-white px-2 py-1 rounded text-xs">Soldado</button>
                <button onclick="rejeitarCadastro(${m.id})" class="bg-red-600 text-white px-2 py-1 rounded text-xs">Rejeitar</button>
            </div>
        </div>
    `).join('');

    containerEdicao.innerHTML = solicitacoesEdicao.length === 0 ? '<p class="text-gray-500 text-sm">Nenhuma solicitação de alteração pendente.</p>' : solicitacoesEdicao.map(s => `
        <div class="flex justify-between items-center bg-amber-50 p-3 rounded border border-amber-200 text-sm">
            <div><strong>${s.militar}</strong> solicitou: <span>${s.descricao}</span><span class="text-xs text-gray-400 block">${s.data}</span></div>
            <div class="space-x-2">
                <button onclick="aprovarEdicao(${s.id})" class="bg-green-600 text-white px-3 py-1 rounded text-xs font-bold">Aprovar</button>
                <button onclick="rejeitarEdicao(${s.id})" class="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold">Recusar</button>
            </div>
        </div>
    `).join('');
}

function aprovarEdicao(id) {
    let s = solicitacoesEdicao.find(item => item.id === id);
    if (s) {
        executarAcaoDireta(s.tipo, s.dados);
        solicitacoesEdicao = solicitacoesEdicao.filter(item => item.id !== id);
        localStorage.setItem('po_solicitacoes_edicao', JSON.stringify(solicitacoesEdicao));
        atualizarTopoLogin();
        carregarPainelAdm();
        alert("Aprovado e aplicado!");
    }
}

function rejeitarEdicao(id) {
    solicitacoesEdicao = solicitacoesEdicao.filter(item => item.id !== id);
    localStorage.setItem('po_solicitacoes_edicao', JSON.stringify(solicitacoesEdicao));
    atualizarTopoLogin();
    carregarPainelAdm();
    alert("Recusado.");
}

function aprovarCadastro(id, perfil) {
    let m = cadastrosPendentes.find(item => item.id === id);
    if (m) { m.status = "aprovado"; m.perfil = perfil; localStorage.setItem('po_cadastros', JSON.stringify(cadastrosPendentes)); carregarPainelAdm(); }
}
function rejeitarCadastro(id) {
    cadastrosPendentes = cadastrosPendentes.filter(item => item.id !== id);
    localStorage.setItem('po_cadastros', JSON.stringify(cadastrosPendentes));
    carregarPainelAdm();
}

function executarAcaoDireta(tipo, dados) {
    if (tipo === 'cautela_baixa') {
        let c = livroCautelas.find(item => item.id === dados.id);
        if (c) c.dataDescautela = dados.data;
        localStorage.setItem('po_cautelas', JSON.stringify(livroCautelas));
        carregarLivroCautelas();
    } else if (tipo === 'consumo_alt') {
        let mat = listaConsumo.find(item => item.id === dados.id);
        if (mat) mat.qtd += dados.valor;
        localStorage.setItem('po_consumo', JSON.stringify(listaConsumo));
        carregarConsumo();
    } else if (tipo === 'missao_status') {
        statusMissoes[dados.rowIndex] = { status: dados.status, observacao: dados.obs };
        localStorage.setItem('po_status_missoes', JSON.stringify(statusMissoes));
        renderizarTabelaMissoes();
        carregarQuadroPrioridades();
    }
}

function iniciarTiragemFalta() {
    let inputData = document.getElementById('data-tiragem-falta');
    if (inputData && !inputData.value) inputData.value = new Date().toISOString().split('T')[0];
    carregarTiragemFalta();
}

function carregarTiragemFalta() {
    let data = document.getElementById('data-tiragem-falta').value;
    let tabela = document.getElementById('tabela-tiragem-falta');
    if (!tabela || !data) return;
    if (!tiragemFaltas[data]) tiragemFaltas[data] = {};

    tabela.innerHTML = EFETIVO_PELOTAO.map(militar => {
        let dadosMil = tiragemFaltas[data][militar] || { status: 'Presente', local: 'Expediente / Pelotão' };
        return `
            <tr class="border-b hover:bg-gray-50 text-sm">
                <td class="p-3 font-medium text-gray-800">${militar}</td>
                <td class="p-3"><select onchange="salvarTiragemFalta('${data}', '${militar}', 'status', this.value)" class="p-1 border rounded text-xs"><option ${dadosMil.status === 'Presente' ? 'selected' : ''}>Presente</option><option ${dadosMil.status === 'Falta' ? 'selected' : ''}>Falta</option><option ${dadosMil.status === 'Dispensa' ? 'selected' : ''}>Dispensa</option><option ${dadosMil.status === 'Serviço' ? 'selected' : ''}>Serviço</option></select></td>
                <td class="p-3"><input type="text" value="${dadosMil.local}" onchange="salvarTiragemFalta('${data}', '${militar}', 'local', this.value)" class="w-full p-1 border rounded text-xs"/></td>
            </tr>
        `;
    }).join('');
}

function salvarTiragemFalta(data, militar, campo, valor) {
    if (!tiragemFaltas[data]) tiragemFaltas[data] = {};
    if (!tiragemFaltas[data][militar]) tiragemFaltas[data][militar] = { status: 'Presente', local: 'Expediente / Pelotão' };
    tiragemFaltas[data][militar][campo] = valor;
    localStorage.setItem('po_tiragem_faltas', JSON.stringify(tiragemFaltas));
}

// --- MISSÕES UNIFICADAS E FILTROS POR ÁREA ---
async function carregarMissoes() {
    atualizarTopoLogin();
    try {
        let [resB, resV] = await Promise.all([fetch(URL_API_BATALHAO), fetch(URL_API_VILA)]);
        let d1 = await resB.json();
        let d2 = await resV.json();

        // Mapeia e ajusta os dados do Batalhão
        let missBatalhao = (d1 || []).map(m => ({ ...m, origemSistema: 'batalhao' }));

        // Mapeia os dados da Vila Militar e define um local padrão caso venha vazio ou undefined
        let missVila = (d2 || []).map(m => {
            let localOriginal = m['Local para realização do serviço'] || m['Local'] || '';
            if (!localOriginal || localOriginal === 'undefined') {
                localOriginal = 'Serviço na Vila Militar (PNR)';
            }
            return {
                ...m,
                'Local para realização do serviço': localOriginal,
                origemSistema: 'vila'
            };
        });

        listaGlobalMissoes = [...missBatalhao, ...missVila];
        renderizarTabelaMissoes();
        carregarQuadroPrioridades();
    } catch (e) { 
        console.error("Erro ao carregar missões:", e); 
    }
}

function filtrarPorArea(especialidade) {
    especialidadeAtual = especialidade;
    ['todos', 'elétrica', 'hidráulica', 'alvenaria', 'pintura', 'carpintaria'].forEach(esp => {
        let btn = document.getElementById(`filtro-${esp}`);
        if(btn) btn.className = (esp === especialidade) ? "bg-gray-800 text-white px-3 py-1.5 rounded text-xs font-bold shadow" : "bg-gray-200 text-gray-700 px-3 py-1.5 rounded text-xs font-bold hover:bg-gray-300";
    });
    renderizarTabelaMissoes();
}

function renderizarTabelaMissoes() {
    let tabela = document.getElementById('tabela-missoes');
    if (!tabela) return;
    tabela.innerHTML = '';
    
    let ativas = listaGlobalMissoes.filter(m => (statusMissoes[m.rowIndex]?.status || 'Solicitada') !== 'Finalizada');
    if (especialidadeAtual !== 'todos') {
        ativas = ativas.filter(m => (m['Qual tipo de serviço?'] || '').toLowerCase().includes(especialidadeAtual));
    }

    if (ativas.length === 0) { tabela.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500 text-sm">Nenhuma missão ativa.</td></tr>'; return; }

    ativas.forEach(m => {
        let st = statusMissoes[m.rowIndex] || { status: 'Solicitada', observacao: '' };
        let posto = "", nomeGuerra = "";
        for (let chave in m) {
            let cl = chave.toLowerCase();
            if (cl.includes('posto') || cl.includes('graduação') || cl.includes('graduacao')) posto = m[chave] || "";
            if (cl.includes('nome') || cl.includes('guerra')) nomeGuerra = m[chave] || "";
        }
        let solicitante = `${posto} ${nomeGuerra}`.trim() || m['Quem solicitou'] || "Não informado";

        tabela.innerHTML += `
            <tr class="border-b hover:bg-gray-50 text-sm">
                <td class="p-3 font-medium">${solicitante}</td>
                <td class="p-3 text-gray-700"><strong>${m['Local para realização do serviço']}</strong><br><span class="text-xs text-gray-500">${m['Descreva de forma sucinta o serviço ou material necessário']}</span></td>
                <td class="p-3 text-gray-600">${m['Qual tipo de serviço?']}<br>${st.observacao ? `<span class="text-xs text-amber-600 italic">Obs: ${st.observacao}</span>` : ''}</td>
                <td class="p-3"><span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold">${st.status}</span></td>
                <td class="p-3"><button onclick="abrirModalGerenciarMissao(${m.rowIndex})" class="bg-gray-800 text-white px-3 py-1 rounded text-xs">Gerenciar</button></td>
            </tr>
        `;
    });
}

function abrirModalGerenciarMissao(rowIndex) {
    if (!usuarioLogado) { alert("Faça login."); abrirModalLogin(); return; }
    let atual = statusMissoes[rowIndex] || { status: 'Solicitada', observacao: '' };
    let modalHtml = `
        <div id="modal-gerenciar" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-md w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-gerenciar').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <select id="ger-status" class="w-full p-2 border rounded bg-gray-50"><option ${atual.status === 'Solicitada' ? 'selected' : ''}>Solicitada</option><option ${atual.status === 'Em Planejamento' ? 'selected' : ''}>Em Planejamento</option><option ${atual.status === 'Em Andamento' ? 'selected' : ''}>Em Andamento</option><option ${atual.status === 'Finalizada' ? 'selected' : ''}>Finalizada</option></select>
                <textarea id="ger-obs" rows="3" class="w-full p-2 border rounded" placeholder="Observações...">${atual.observacao}</textarea>
                <button onclick="solicitarAlteracaoAoAdm('missao_status', { rowIndex: ${rowIndex}, status: document.getElementById('ger-status').value, obs: document.getElementById('ger-obs').value.trim() }, 'Atualizar status da missão'); document.getElementById('modal-gerenciar').remove();" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Solicitar Alteração</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function renderizarMissoesFinalizadas() {
    let tabela = document.getElementById('tabela-missões-finalizadas');
    if (!tabela) return;
    let finalizadas = listaGlobalMissoes.filter(m => statusMissoes[m.rowIndex]?.status === 'Finalizada');
    if (finalizadas.length === 0) { tabela.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-500 text-sm">Nenhuma finalizada.</td></tr>'; return; }
    tabela.innerHTML = finalizadas.map(m => `
        <tr class="border-b bg-green-50 text-sm">
            <td class="p-3">${m['Quem solicitou'] || 'Militar'}</td>
            <td class="p-3">${m['Local para realização do serviço']}</td>
            <td class="p-3">${m['Qual tipo de serviço?']}</td>
            <td class="p-3"><span class="bg-green-200 text-green-800 px-2 py-1 rounded text-xs font-bold">Finalizada</span></td>
        </tr>
    `).join('');
}

// --- QUADRO DE PRIORIDADES E CALENDÁRIO DIÁRIO ---
function carregarQuadroPrioridades() {
    let container = document.getElementById('painel-prioridades-lista');
    if (!container) return;
    if (painelPrioridades.length === 0) { container.innerHTML = '<p class="text-gray-500 text-sm italic">Nenhuma prioridade.</p>'; return; }
    container.innerHTML = painelPrioridades.map((rowIndex, index) => {
        let m = listaGlobalMissoes.find(item => item.rowIndex === rowIndex);
        if (!m) return '';
        return `
            <div class="bg-gray-50 p-4 rounded-lg border flex justify-between items-center gap-3 shadow-sm">
                <div><span class="bg-gray-800 text-white font-bold text-xs px-2 py-0.5 rounded">#${index + 1}</span><strong class="text-xs text-gray-600 ml-1">${m['Local para realização do serviço']}</strong><p class="text-sm text-gray-800">${m['Descreva de forma sucinta o serviço ou material necessário']}</p></div>
                <button onclick="removerPrioridade(${rowIndex})" class="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">Remover</button>
            </div>
        `;
    }).join('');
}

function abrirModalAdicionarPrioridade() {
    let pendentes = listaGlobalMissoes.filter(m => (statusMissoes[m.rowIndex]?.status || 'Solicitada') !== 'Finalizada' && !painelPrioridades.includes(m.rowIndex));
    if (pendentes.length === 0) { alert("Nenhuma missão disponível."); return; }
    let opcoesHtml = pendentes.map(m => `<option value="${m.rowIndex}">${m['Local para realização do serviço']} - ${m['Descreva de forma sucinta o serviço ou material necessário']}</option>`).join('');
    let modalHtml = `
        <div id="modal-add-prio" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-md w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-add-prio').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <select id="select-prio-row" class="w-full p-2 border rounded text-sm bg-gray-50">${opcoesHtml}</select>
                <button onclick="painelPrioridades.push(parseInt(document.getElementById('select-prio-row').value)); localStorage.setItem('po_prioridades', JSON.stringify(painelPrioridades)); document.getElementById('modal-add-prio').remove(); carregarQuadroPrioridades();" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Adicionar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function removerPrioridade(rowIndex) {
    painelPrioridades = painelPrioridades.filter(id => id !== rowIndex);
    localStorage.setItem('po_prioridades', JSON.stringify(painelPrioridades));
    carregarQuadroPrioridades();
}

function iniciarCalendarioDiario() {
    let inputData = document.getElementById('filtro-data-diario');
    if (inputData && !inputData.value) inputData.value = new Date().toISOString().split('T')[0];
    carregarRelatorioDiario();
}

function carregarRelatorioDiario() {
    let dataEscolhida = document.getElementById('filtro-data-diario').value;
    document.getElementById('titulo-data-selecionada').innerText = dataEscolhida ? dataEscolhida.split('-').reverse().join('/') : '-';
    let container = document.getElementById('conteudo-relatorio-diario');
    let registrosDoDia = relatoriosDiarios.filter(r => r.data === dataEscolhida);
    document.getElementById('total-mes').innerText = relatoriosDiarios.filter(r => r.data.startsWith(dataEscolhida.substring(0, 7))).length;

    if (registrosDoDia.length === 0) { container.innerHTML = '<p class="text-gray-500 text-sm">Nenhum serviço registrado.</p>'; return; }

    container.innerHTML = registrosDoDia.map(r => `
        <div class="bg-gray-50 p-4 rounded-lg border space-y-2 shadow-sm">
            <p class="text-sm text-gray-800"><strong>[${r.tipo}]</strong> ${r.local}</p>
            <p class="text-xs text-gray-600"><strong>Militares:</strong> ${r.militares}</p>
            <p class="text-xs text-gray-700 bg-white p-2 rounded border"><strong>Obs:</strong> ${r.observacao}</p>
            ${r.foto ? `<img src="${r.foto}" class="w-full h-40 object-cover rounded mt-2"/>` : ''}
        </div>
    `).join('');
}

function abrirModalAdicionarRelato() {
    if (!usuarioLogado) { alert("Faça login."); return; }
    let hoje = document.getElementById('filtro-data-diario').value || new Date().toISOString().split('T')[0];
    let checkboxesMilitares = EFETIVO_PELOTAO.map(m => `<label class="flex items-center space-x-2 text-xs bg-gray-50 p-1 rounded border cursor-pointer"><input type="checkbox" name="militar-checkbox" value="${m}"/><span>${m}</span></label>`).join('');

    let modalHtml = `
        <div id="modal-relato" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div class="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 my-8 relative">
                <button onclick="document.getElementById('modal-relato').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="font-bold text-lg">Registrar Trabalho Diário</h3>
                <input type="date" id="rel-data" value="${hoje}" class="w-full p-2 border rounded text-sm"/>
                <div class="max-h-36 overflow-y-auto border rounded p-2 grid grid-cols-2 gap-2 bg-white">${checkboxesMilitares}</div>
                <select id="rel-tipo" class="w-full p-2 border rounded text-sm bg-gray-50"><option>Elétrica</option><option>Hidráulica</option><option>Alvenaria</option><option>Pintura</option><option>Carpintaria</option><option>Geral</option></select>
                <input type="text" id="rel-local" placeholder="Local da Execução" class="w-full p-2 border rounded text-sm"/>
                <textarea id="rel-obs" rows="2" class="w-full p-2 border rounded text-sm" placeholder="Observação..."></textarea>
                <input type="file" id="rel-foto" accept="image/*" class="w-full p-2 border rounded text-xs"/>
                <div class="flex justify-end space-x-2 pt-3 border-t">
                    <button onclick="document.getElementById('modal-relato').remove()" class="bg-gray-300 px-3 py-2 rounded text-xs">Cancelar</button>
                    <button onclick="salvarRelatorioDiario()" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold">Salvar</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function salvarRelatorioDiario() {
    let data = document.getElementById('rel-data').value;
    let checkboxes = document.querySelectorAll('input[name="militar-checkbox"]:checked');
    let militares = Array.from(checkboxes).map(cb => cb.value).join(', ');
    let tipo = document.getElementById('rel-tipo').value;
    let local = document.getElementById('rel-local').value.trim();
    let observacao = document.getElementById('rel-obs').value.trim();
    let inputFoto = document.getElementById('rel-foto');

    if (!local || !observacao || !militares) { alert("Preencha todos os campos e selecione os militares."); return; }
    let horario = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    if (inputFoto.files && inputFoto.files[0]) {
        let reader = new FileReader();
        reader.onload = function(e) {
            relatoriosDiarios.push({ data, militares, tipo, local, observacao, militarResp: usuarioLogado.nome, horario, foto: e.target.result });
            localStorage.setItem('po_relatorios', JSON.stringify(relatoriosDiarios));
            document.getElementById('modal-relato').remove();
            carregarRelatorioDiario();
            carregarInformeDiarioPrincipal();
            alert("Salvo!");
        };
        reader.readAsDataURL(inputFoto.files[0]);
    } else {
        relatoriosDiarios.push({ data, militares, tipo, local, observacao, militarResp: usuarioLogado.nome, horario, foto: null });
        localStorage.setItem('po_relatorios', JSON.stringify(relatoriosDiarios));
        document.getElementById('modal-relato').remove();
        carregarRelatorioDiario();
        carregarInformeDiarioPrincipal();
        alert("Salvo!");
    }
}

function carregarInformeDiarioPrincipal() {
    let container = document.getElementById('informe-diario-principal');
    let spanData = document.getElementById('data-informe-hoje');
    if (!container) return;

    let hoje = new Date().toISOString().split('T')[0];
    if(spanData) spanData.innerText = "Hoje: " + hoje.split('-').reverse().join('/');
    let registrosHoje = relatoriosDiarios.filter(r => r.data === hoje);

    if (registrosHoje.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-sm italic col-span-2">Nenhum serviço registrado hoje.</p>';
        return;
    }

    container.innerHTML = registrosHoje.map(r => `
        <div class="bg-gray-50 p-4 rounded-lg border space-y-2 shadow-sm">
            <p class="text-sm text-gray-800"><strong>[${r.tipo}]</strong> ${r.local}</p>
            <p class="text-xs text-gray-600"><strong>Militares:</strong> ${r.militares}</p>
            <p class="text-xs text-gray-700 bg-white p-2 rounded border">${r.observacao}</p>
            ${r.foto ? `<img src="${r.foto}" class="w-full h-40 object-cover rounded mt-2"/>` : ''}
        </div>
    `).join('');
}

// --- LIVRO DE CAUTELA E ESTOQUE ---
function carregarLivroCautelas() {
    let tabela = document.getElementById('tabela-livro-cautela');
    if (!tabela) return;
    if (livroCautelas.length === 0) { tabela.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-gray-500 text-sm">Nenhuma cautela.</td></tr>'; return; }
    
    tabela.innerHTML = livroCautelas.map(c => {
        let baixado = c.dataDescautela && c.dataDescautela.trim() !== "";
        return `
            <tr class="border-b text-sm ${baixado ? 'bg-green-50' : ''}">
                <td class="p-3">${c.dataCautela}</td>
                <td class="p-3">${c.militar}</td>
                <td class="p-3">${c.material} (${c.qtd})</td>
                <td class="p-3">${c.destino}</td>
                <td class="p-3 font-semibold ${baixado ? 'text-green-700' : 'text-yellow-600'}">${baixado ? '✅ Descautelado em ' + c.dataDescautela.split('-').reverse().join('/') : 'Em Cautela'}</td>
                <td class="p-3">${!baixado ? `<button onclick="abrirModalDescautela(${c.id})" class="bg-blue-600 text-white px-2 py-1 rounded text-xs">Descautelar</button>` : '<span class="text-xs text-green-700 font-bold">Finalizado</span>'}</td>
            </tr>
        `;
    }).join('');
}

function abrirModalDescautela(id) {
    let hoje = new Date().toISOString().split('T')[0];
    let modalHtml = `
        <div id="modal-descautela" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-sm w-full p-6 shadow-xl space-y-4 border-t-4 border-blue-600 relative">
                <button onclick="document.getElementById('modal-descautela').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="font-bold">Realizar Descautela</h3>
                <input type="date" id="descaut-data" value="${hoje}" class="w-full p-2 border rounded text-sm"/>
                <button onclick="solicitarAlteracaoAoAdm('cautela_baixa', { id: ${id}, data: document.getElementById('descaut-data').value }, 'Descautelar material ID ${id}'); document.getElementById('modal-descautela').remove();" class="bg-blue-600 text-white px-4 py-2 rounded text-xs font-bold w-full">Solicitar Descautela</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function abrirModalNovaCautela() {
    if (!usuarioLogado) { alert("Faça login."); return; }
    let hoje = new Date().toISOString().split('T')[0];
    let modalHtml = `
        <div id="modal-cautela" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-md w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-cautela').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="text-lg font-bold">Nova Cautela</h3>
                <input type="date" id="caut-data" value="${hoje}" class="w-full p-2 border rounded text-sm"/>
                <input type="text" id="caut-militar" value="${usuarioLogado.nome}" class="w-full p-2 border rounded text-sm"/>
                <input type="text" id="caut-material" placeholder="Material" class="w-full p-2 border rounded text-sm"/>
                <input type="text" id="caut-qtd" placeholder="Qtd" class="w-full p-2 border rounded text-sm"/>
                <input type="text" id="caut-destino" placeholder="Destino" class="w-full p-2 border rounded text-sm"/>
                <button onclick="salvarNovaCautela()" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Salvar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function salvarNovaCautela() {
    let dataCautela = document.getElementById('caut-data').value;
    let militar = document.getElementById('caut-militar').value.trim();
    let material = document.getElementById('caut-material').value.trim();
    let qtd = document.getElementById('caut-qtd').value.trim();
    let destino = document.getElementById('caut-destino').value.trim();
    if (!material || !qtd || !destino) { alert("Preencha tudo."); return; }
    livroCautelas.push({ id: Date.now(), dataCautela, militar, material, qtd, destino, dataDescautela: "" });
    localStorage.setItem('po_cautelas', JSON.stringify(livroCautelas));
    document.getElementById('modal-cautela').remove();
    carregarLivroCautelas();
    alert("Salvo!");
}

function carregarConsumo() {
    let tabela = document.getElementById('tabela-consumo');
    if (!tabela) return;
    listaConsumo = listaConsumo.filter(item => item.qtd > 0);
    localStorage.setItem('po_consumo', JSON.stringify(listaConsumo));
    if (listaConsumo.length === 0) { tabela.innerHTML = '<tr><td colspan="3" class="p-4 text-center text-gray-500 text-sm">Nenhum consumo.</td></tr>'; return; }
    tabela.innerHTML = listaConsumo.map(m => `
        <tr class="border-b text-sm">
            <td class="p-3 font-medium">${m.nome}</td>
            <td class="p-3 font-bold">${m.qtd}</td>
            <td class="p-3 space-x-2">
                <button onclick="solicitarAlteracaoAoAdm('consumo_alt', { id: ${m.id}, valor: 1 }, 'Adicionar 1 un de ${m.nome}')" class="bg-green-600 text-white px-2 py-1 rounded text-xs">+ Adicionar</button>
                <button onclick="solicitarAlteracaoAoAdm('consumo_alt', { id: ${m.id}, valor: -1 }, 'Dar baixa de 1 un em ${m.nome}')" class="bg-amber-600 text-white px-2 py-1 rounded text-xs">- Baixa</button>
            </td>
        </tr>
    `).join('');
}

function carregarEmpenhos() {
    let tabela = document.getElementById('tabela-empenhos');
    if (!tabela) return;
    if (listaEmpenhos.length === 0) { tabela.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500 text-sm">Nenhum empenho.</td></tr>'; return; }
    tabela.innerHTML = listaEmpenhos.map(e => `
        <tr class="border-b text-sm">
            <td class="p-3 font-medium">${e.empresa}</td>
            <td class="p-3 text-gray-600">${e.email || '-'}<br><span class="text-xs text-gray-400">${e.contato || ''}</span></td>
            <td class="p-3">${e.nc}</td>
            <td class="p-3"><input type="text" value="${e.situacao || ''}" onchange="atualizarSituacaoEmpenho(${e.id}, this.value)" class="w-full p-1.5 border rounded text-xs bg-white font-medium text-amber-700"/></td>
            <td class="p-3"><button onclick="removerEmpenho(${e.id})" class="bg-red-600 text-white px-2.5 py-1 rounded text-xs">Excluir</button></td>
        </tr>
    `).join('');
}

function atualizarSituacaoEmpenho(id, novaSit) {
    let emp = listaEmpenhos.find(item => item.id === id);
    if (emp) { emp.situacao = novaSit; localStorage.setItem('po_empenhos', JSON.stringify(listaEmpenhos)); alert("Situação atualizada!"); }
}

function removerEmpenho(id) {
    if (confirm("Excluir empenho?")) {
        listaEmpenhos = listaEmpenhos.filter(item => item.id !== id);
        localStorage.setItem('po_empenhos', JSON.stringify(listaEmpenhos));
        carregarEmpenhos();
    }
}

function carregarPermanentes() {
    let tabela = document.getElementById('tabela-permanentes');
    if (!tabela) return;
    if (listaPermanentes.length === 0) { tabela.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-500 text-sm">Nenhum permanente.</td></tr>'; return; }
    tabela.innerHTML = listaPermanentes.map(m => `
        <tr class="border-b text-sm">
            <td class="p-3 font-medium">${m.nome}</td>
            <td class="p-3">${m.qtd}</td>
            <td class="p-3"><input type="text" value="${m.status || 'Operacional'}" onchange="atualizarStatusPermanente(${m.id}, this.value)" class="w-full p-1 border rounded text-xs bg-white text-blue-700"/></td>
            <td class="p-3"><button onclick="removerPermanente(${m.id})" class="bg-red-600 text-white px-2.5 py-1 rounded text-xs">Excluir</button></td>
        </tr>
    `).join('');
}

function atualizarStatusPermanente(id, status) {
    let m = listaPermanentes.find(item => item.id === id);
    if (m) { m.status = status; localStorage.setItem('po_permanentes', JSON.stringify(listaPermanentes)); alert("Status atualizado!"); }
}

function removerPermanente(id) {
    if (confirm("Excluir permanente?")) {
        listaPermanentes = listaPermanentes.filter(item => item.id !== id);
        localStorage.setItem('po_permanentes', JSON.stringify(listaPermanentes));
        carregarPermanentes();
    }
}

function abrirModalAdicionarItemMaterial() {
    if (!usuarioLogado) { alert("Faça login."); return; }
    let modalHtml = `
        <div id="modal-add-mat" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-md w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-add-mat').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <select id="mat-tipo" onchange="mudarTipoModalMaterial()" class="w-full p-2 border rounded text-sm bg-gray-50"><option value="empenho">Empenho</option><option value="consumo">Consumo</option><option value="permanente">Permanente</option></select>
                <div id="campos-empenho" class="space-y-2">
                    <input type="text" id="emp-empresa" placeholder="Empresa" class="w-full p-2 border rounded text-sm"/>
                    <input type="email" id="emp-email" placeholder="E-mail" class="w-full p-2 border rounded text-sm"/>
                    <input type="text" id="emp-contato" placeholder="Contato" class="w-full p-2 border rounded text-sm"/>
                    <input type="text" id="emp-nc" placeholder="Número NC" class="w-full p-2 border rounded text-sm"/>
                    <input type="text" id="emp-situacao" placeholder="Situação" class="w-full p-2 border rounded text-sm"/>
                </div>
                <div id="campos-material" class="space-y-2 hidden">
                    <input type="text" id="mat-nome" placeholder="Nome do Material" class="w-full p-2 border rounded text-sm"/>
                    <input type="number" id="mat-qtd" placeholder="Quantidade" class="w-full p-2 border rounded text-sm"/>
                    <input type="text" id="mat-status" placeholder="Status (Ex: Operacional / Baixado)" class="w-full p-2 border rounded text-sm hidden"/>
                </div>
                <button onclick="salvarNovoItemMaterial()" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Salvar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function mudarTipoModalMaterial() {
    let tipo = document.getElementById('mat-tipo').value;
    document.getElementById('campos-empenho').classList.toggle('hidden', tipo !== 'empenho');
    document.getElementById('campos-material').classList.toggle('hidden', tipo === 'empenho');
    document.getElementById('mat-status').classList.toggle('hidden', tipo !== 'permanente');
}

function salvarNovoItemMaterial() {
    let tipo = document.getElementById('mat-tipo').value;
    if (tipo === 'empenho') {
        let empresa = document.getElementById('emp-empresa').value.trim();
        let email = document.getElementById('emp-email').value.trim();
        let contato = document.getElementById('emp-contato').value.trim();
        let nc = document.getElementById('emp-nc').value.trim();
        let situacao = document.getElementById('emp-situacao').value.trim();
        if (!empresa || !nc) { alert("Preencha empresa e NC."); return; }
        listaEmpenhos.push({ id: Date.now(), empresa, email, contato, nc, situacao });
        localStorage.setItem('po_empenhos', JSON.stringify(listaEmpenhos));
        carregarEmpenhos();
    } else {
        let nome = document.getElementById('mat-nome').value.trim();
        let qtd = parseInt(document.getElementById('mat-qtd').value);
        let status = document.getElementById('mat-status').value.trim() || 'Operacional';
        if (!nome || isNaN(qtd)) { alert("Preencha tudo."); return; }
        if (tipo === 'consumo') {
            listaConsumo.push({ id: Date.now(), nome, qtd });
            localStorage.setItem('po_consumo', JSON.stringify(listaConsumo));
            carregarConsumo();
        } else {
            listaPermanentes.push({ id: Date.now(), nome, qtd, status });
            localStorage.setItem('po_permanentes', JSON.stringify(listaPermanentes));
            carregarPermanentes();
        }
    }
    document.getElementById('modal-add-mat').remove();
    alert("Salvo!");
}

window.onload = function() {
    if (localStorage.getItem('po_usuario')) {
        usuarioLogado = JSON.parse(localStorage.getItem('po_usuario'));
    }
    atualizarTopoLogin();
    carregarMissoes();
};