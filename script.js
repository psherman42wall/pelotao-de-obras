/// --- CONFIGURAÇÃO FIREBASE (Tempo Real) ---
const firebaseConfig = {
    apiKey: "AIzaSyC69UKO5qYloTf4YUFbIGZFijA1F5FqyVc",
    authDomain: "pelotao-de-obras.firebaseapp.com",
    databaseURL: "https://pelotao-de-obras-default-rtdb.firebaseio.com", // Link do banco adicionado
    projectId: "pelotao-de-obras",
    storageBucket: "pelotao-de-obras.firebasestorage.app",
    messagingSenderId: "1073583860434",
    appId: "1:1073583860434:web:2d9701da47c54278d35b0b"
};

// Inicializa o Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// --- APIs DO GOOGLE SHEETS (Para as Missões) ---
const URL_API_BATALHAO = "https://script.google.com/macros/s/AKfycbyx93YJ6wk0x4-jJ_xNySFdwAqC2lQ9abBmATFFNB1ecnvkKXcdFhtoFSHTTvPjInln/exec";
const URL_API_VILA = "https://script.google.com/macros/s/AKfycbxYxf98kH0LYkqb5s8DuelN5YKNTIgyxJDpz_UdYNKVsHoYlBigISNvbF0tOgbbRBo-Ug/exec";

// --- VARIÁVEIS GLOBAIS ---
let usuarioLogado = JSON.parse(localStorage.getItem('po_usuario')) || null;
let listaGlobalMissoes = [];
let especialidadeAtual = 'todos';

// Variáveis que agora vêm da nuvem
let cadastrosPendentes = [];
let relatoriosDiarios = [];
let livroCautelas = [];
let listaEmpenhos = [];
let listaConsumo = [];
let listaPermanentes = [];
let statusMissoes = {};
let painelPrioridades = [];
let solicitacoesEdicao = [];
let tiragemFaltas = {};

// --- LISTA DO PELOTÃO ---
const EFETIVO_PELOTAO = [
    "Sgt Paulo Sérgio", "Cb Do Nascimento", "Cb Manoel", "Cb Santos Barbosa", "Cb Gabriel", "Cb Beserra", "Cb Anthony", "Cb Lima Silva",
    "Sd Farias", "Sd França", "Sd Lima", "Sd Augusto", "Sd Grecco", "Sd Carlos", "Sd Linyck", "Sd Neres", "Sd Barbalho", "Sd Assis", "Sd Matheus Ferreira", "Sd Neto",
    "Al Gonçalves", "Al Maia", "Al Dornelas"
];

// Função auxiliar para evitar erro de array do Firebase
function objToArray(obj) {
    return obj ? (Array.isArray(obj) ? obj : Object.values(obj)) : [];
}

// --- ESCUTADORES DA NUVEM (Ao vivo) ---
db.ref('cadastrosPendentes').on('value', snap => { cadastrosPendentes = objToArray(snap.val()); atualizarTopoLogin(); carregarPainelAdm(); });
db.ref('relatoriosDiarios').on('value', snap => { relatoriosDiarios = objToArray(snap.val()); carregarRelatorioDiario(); carregarInformeDiarioPrincipal(); });
db.ref('livroCautelas').on('value', snap => { livroCautelas = objToArray(snap.val()); carregarLivroCautelas(); });
db.ref('listaEmpenhos').on('value', snap => { listaEmpenhos = objToArray(snap.val()); carregarEmpenhos(); });
db.ref('listaConsumo').on('value', snap => { listaConsumo = objToArray(snap.val()); carregarConsumo(); });
db.ref('listaPermanentes').on('value', snap => { listaPermanentes = objToArray(snap.val()); carregarPermanentes(); });
db.ref('statusMissoes').on('value', snap => { statusMissoes = snap.val() || {}; renderizarTabelaMissoes(); renderizarMissoesFinalizadas(); carregarQuadroPrioridades(); });
db.ref('painelPrioridades').on('value', snap => { painelPrioridades = objToArray(snap.val()); carregarQuadroPrioridades(); });
db.ref('solicitacoesEdicao').on('value', snap => { solicitacoesEdicao = objToArray(snap.val()); atualizarTopoLogin(); carregarPainelAdm(); });
db.ref('tiragemFaltas').on('value', snap => { tiragemFaltas = snap.val() || {}; carregarTiragemFalta(); });

// --- NAVEGAÇÃO ---
function mudarAba(abaId) {
    document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`aba-${abaId}`).classList.remove('hidden');
    if (abaId === 'principal') { carregarMissoes(); carregarInformeDiarioPrincipal(); carregarQuadroPrioridades(); }
    if (abaId === 'missoes') carregarMissoes();
    if (abaId === 'finalizadas') renderizarMissoesFinalizadas();
    if (abaId === 'diario') iniciarCalendarioDiario();
    if (abaId === 'materiais') { carregarLivroCautelas(); carregarEmpenhos(); carregarConsumo(); carregarPermanentes(); }
    if (abaId === 'adm') { carregarPainelAdm(); iniciarTiragemFalta(); }
}

function mudarSubAbaMateriais(sub) {
    ['cautela', 'empenhos', 'consumo', 'permanentes'].forEach(s => {
        document.getElementById(`subconteudo-${s}`)?.classList.add('hidden');
        document.getElementById(`subtab-${s}`)?.classList.replace('bg-gray-800', 'bg-gray-200');
        document.getElementById(`subtab-${s}`)?.classList.replace('text-white', 'text-gray-700');
    });
    document.getElementById(`subconteudo-${sub}`).classList.remove('hidden');
    document.getElementById(`subtab-${sub}`).className = "bg-gray-800 text-white px-4 py-2 rounded text-xs font-bold shadow whitespace-nowrap";
}

// --- LOGIN ---
function atualizarTopoLogin() {
    let area = document.getElementById('area-login-topo');
    let menuAdm = document.getElementById('menu-aba-adm');
    let badgePend = document.getElementById('contador-pendencias-adm');
    if (!area) return;

    if(badgePend) badgePend.innerText = cadastrosPendentes.filter(m => m.status === 'pendente').length + solicitacoesEdicao.length;

    if (usuarioLogado) {
        area.innerHTML = `<span class="text-xs text-amber-300 font-semibold">👤 ${usuarioLogado.nome}</span><button onclick="fazerLogout()" class="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">Sair</button>`;
        if (menuAdm) menuAdm.classList.toggle('hidden', usuarioLogado.perfil !== 'admin');
    } else {
        area.innerHTML = `<button onclick="abrirModalLogin()" class="bg-amber-500 text-white px-3 py-1.5 rounded text-xs font-bold shadow">🔑 Entrar</button><button onclick="abrirModalCadastroMilitar()" class="bg-gray-700 text-white px-3 py-1.5 rounded text-xs font-bold shadow">📝 Cadastre-se</button>`;
        if (menuAdm) menuAdm.classList.add('hidden');
    }
}

function abrirModalLogin() {
    let modalHtml = `
        <div id="modal-login" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div class="bg-white rounded-lg max-w-sm w-full p-6 shadow-xl space-y-4 border-t-4 border-amber-500 relative">
                <button onclick="document.getElementById('modal-login').remove()" class="absolute top-3 right-3 text-gray-400 font-bold text-xl">&times;</button>
                <h3 class="text-lg font-bold">Entrar no Sistema</h3>
                <input type="text" id="login-nome" placeholder="Nome / Posto de Guerra" class="w-full p-2 border rounded text-sm"/>
                <input type="password" id="login-senha" placeholder="Senha" class="w-full p-2 border rounded text-sm"/>
                <label class="flex items-center space-x-2 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" id="login-manter" class="rounded text-amber-600"/><span>Manter-me conectado</span>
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
    db.ref('cadastrosPendentes').set(cadastrosPendentes);
    alert("Enviado para o ADM!");
    document.getElementById('modal-cad-mil').remove();
}

// --- ADM E APROVAÇÕES ---
function solicitarAlteracaoAoAdm(tipo, dadosNovos, descricaoAcao) {
    if (!usuarioLogado) { alert("Faça login."); return; }
    if (usuarioLogado.perfil === 'admin') {
        executarAcaoDireta(tipo, dadosNovos);
        alert("Feito!");
        return;
    }
    solicitacoesEdicao.push({ id: Date.now(), militar: usuarioLogado.nome, descricao: descricaoAcao, tipo: tipo, dados: dadosNovos, data: new Date().toLocaleDateString('pt-BR') });
    db.ref('solicitacoesEdicao').set(solicitacoesEdicao);
    alert("📝 Enviado para aprovação do ADM.");
}

function carregarPainelAdm() {
    let containerAdm = document.getElementById('tabela-solicitacoes-adm');
    let containerEdicao = document.getElementById('tabela-solicitacoes-edicao');
    if (!containerAdm || !usuarioLogado || usuarioLogado.perfil !== 'admin') return;

    let pend = cadastrosPendentes.filter(m => m.status === "pendente");
    containerAdm.innerHTML = pend.length === 0 ? '<p class="text-gray-500 text-sm">Nenhuma solicitação.</p>' : pend.map(m => `
        <div class="flex justify-between items-center bg-gray-50 p-3 rounded border">
            <span>${m.posto} ${m.nome}</span>
            <div class="space-x-2">
                <button onclick="aprovarCadastro(${m.id}, 'cabo')" class="bg-blue-600 text-white px-2 py-1 rounded text-xs">Cabo</button>
                <button onclick="aprovarCadastro(${m.id}, 'soldado')" class="bg-green-600 text-white px-2 py-1 rounded text-xs">Soldado</button>
                <button onclick="rejeitarCadastro(${m.id})" class="bg-red-600 text-white px-2 py-1 rounded text-xs">Rejeitar</button>
            </div>
        </div>
    `).join('');

    containerEdicao.innerHTML = solicitacoesEdicao.length === 0 ? '<p class="text-gray-500 text-sm">Nenhuma pendência.</p>' : solicitacoesEdicao.map(s => `
        <div class="flex justify-between items-center bg-amber-50 p-3 rounded border border-amber-200 text-sm">
            <div><strong>${s.militar}</strong> solicitou: <span>${s.descricao}</span><span class="text-xs text-gray-400 block">${s.data}</span></div>
            <div class="space-x-2">
                <button onclick="aprovarEdicao(${s.id})" class="bg-green-600 text-white px-3 py-1 rounded text-xs">Aprovar</button>
                <button onclick="rejeitarEdicao(${s.id})" class="bg-red-600 text-white px-3 py-1 rounded text-xs">Recusar</button>
            </div>
        </div>
    `).join('');
}

function aprovarEdicao(id) {
    let s = solicitacoesEdicao.find(item => item.id === id);
    if (s) {
        executarAcaoDireta(s.tipo, s.dados);
        solicitacoesEdicao = solicitacoesEdicao.filter(item => item.id !== id);
        db.ref('solicitacoesEdicao').set(solicitacoesEdicao);
    }
}

function rejeitarEdicao(id) {
    solicitacoesEdicao = solicitacoesEdicao.filter(item => item.id !== id);
    db.ref('solicitacoesEdicao').set(solicitacoesEdicao);
}

function aprovarCadastro(id, perfil) {
    let m = cadastrosPendentes.find(item => item.id === id);
    if (m) { m.status = "aprovado"; m.perfil = perfil; db.ref('cadastrosPendentes').set(cadastrosPendentes); }
}

function rejeitarCadastro(id) {
    cadastrosPendentes = cadastrosPendentes.filter(item => item.id !== id);
    db.ref('cadastrosPendentes').set(cadastrosPendentes);
}

function executarAcaoDireta(tipo, dados) {
    if (tipo === 'cautela_baixa') {
        let c = livroCautelas.find(item => item.id === dados.id);
        if (c) c.dataDescautela = dados.data;
        db.ref('livroCautelas').set(livroCautelas);
    } else if (tipo === 'consumo_alt') {
        let mat = listaConsumo.find(item => item.id === dados.id);
        if (mat) mat.qtd += dados.valor;
        db.ref('listaConsumo').set(listaConsumo);
    } else if (tipo === 'missao_status') {
        statusMissoes[dados.rowIndex] = { status: dados.status, observacao: dados.obs };
        db.ref('statusMissoes').set(statusMissoes);
    }
}

// --- TIRAGEM DE FALTAS ---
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
                <td class="p-3 font-medium">${militar}</td>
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
    db.ref('tiragemFaltas').set(tiragemFaltas);
}

// --- MISSÕES GOOGLE SHEETS ---
async function carregarMissoes() {
    atualizarTopoLogin();
    try {
        let [resB, resV] = await Promise.all([fetch(URL_API_BATALHAO), fetch(URL_API_VILA)]);
        let d1 = await resB.json();
        let d2 = await resV.json();
        let missBatalhao = (d1 || []).map(m => ({ ...m, origemSistema: 'batalhao' }));
        let missVila = (d2 || []).map(m => {
            let loc = m['Local para realização do serviço'] || m['Local'] || '';
            if (!loc || loc === 'undefined') loc = 'Serviço na Vila Militar (PNR)';
            return { ...m, 'Local para realização do serviço': loc, origemSistema: 'vila' };
        });
        listaGlobalMissoes = [...missBatalhao, ...missVila];
        renderizarTabelaMissoes();
        carregarQuadroPrioridades();
    } catch (e) { console.error(e); }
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
    if (especialidadeAtual !== 'todos') ativas = ativas.filter(m => (m['Qual tipo de serviço?'] || '').toLowerCase().includes(especialidadeAtual));
    if (ativas.length === 0) { tabela.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500 text-sm">Nenhuma missão ativa.</td></tr>'; return; }

    ativas.forEach(m => {
        let st = statusMissoes[m.rowIndex] || { status: 'Solicitada', observacao: '' };
        let posto = "", nomeGuerra = "";
        for (let chave in m) {
            let cl = chave.toLowerCase();
            if (cl.includes('posto') || cl.includes('graduação')) posto = m[chave] || "";
            if (cl.includes('nome') || cl.includes('guerra')) nomeGuerra = m[chave] || "";
        }
        let solicitante = `${posto} ${nomeGuerra}`.trim() || m['Quem solicitou'] || "Não informado";

        tabela.innerHTML += `
            <tr class="border-b hover:bg-gray-50 text-sm">
                <td class="p-3 font-medium">${solicitante}</td>
                <td class="p-3"><strong>${m['Local para realização do serviço']}</strong><br><span class="text-xs text-gray-500">${m['Descreva de forma sucinta o serviço ou material necessário']}</span></td>
                <td class="p-3">${m['Qual tipo de serviço?']}<br>${st.observacao ? `<span class="text-xs text-amber-600 italic">Obs: ${st.observacao}</span>` : ''}</td>
                <td class="p-3"><span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold">${st.status}</span></td>
                <td class="p-3"><button onclick="abrirModalGerenciarMissao(${m.rowIndex})" class="bg-gray-800 text-white px-3 py-1 rounded text-xs">Gerenciar</button></td>
            </tr>
        `;
    });
}

function abrirModalGerenciarMissao(rowIndex) {
    if (!usuarioLogado) { alert("Faça login."); return; }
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

// --- PRIORIDADES E RELATÓRIOS DIÁRIOS ---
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
                <button onclick="painelPrioridades.push(parseInt(document.getElementById('select-prio-row').value)); db.ref('painelPrioridades').set(painelPrioridades); document.getElementById('modal-add-prio').remove();" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Adicionar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function removerPrioridade(rowIndex) {
    painelPrioridades = painelPrioridades.filter(id => id !== rowIndex);
    db.ref('painelPrioridades').set(painelPrioridades);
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
                <button onclick="salvarRelatorioDiario()" class="bg-amber-500 text-white px-4 py-2 rounded text-xs font-bold w-full">Salvar</button>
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
            db.ref('relatoriosDiarios').set(relatoriosDiarios);
            document.getElementById('modal-relato').remove();
            alert("Salvo na nuvem!");
        };
        reader.readAsDataURL(inputFoto.files[0]);
    } else {
        relatoriosDiarios.push({ data, militares, tipo, local, observacao, militarResp: usuarioLogado.nome, horario, foto: null });
        db.ref('relatoriosDiarios').set(relatoriosDiarios);
        document.getElementById('modal-relato').remove();
        alert("Salvo na nuvem!");
    }
}

function carregarInformeDiarioPrincipal() {
    let container = document.getElementById('informe-diario-principal');
    let spanData = document.getElementById('data-informe-hoje');
    if (!container) return;

    let hoje = new Date().toISOString().split('T')[0];
    if(spanData) spanData.innerText = "Hoje: " + hoje.split('-').reverse().join('/');
    let registrosHoje = relatoriosDiarios.filter(r => r.data === hoje);

    if (registrosHoje.length === 0) { container.innerHTML = '<p class="text-gray-500 text-sm italic col-span-2">Nenhum serviço registrado hoje.</p>'; return; }

    container.innerHTML = registrosHoje.map(r => `
        <div class="bg-gray-50 p-4 rounded-lg border space-y-2 shadow-sm">
            <p class="text-sm text-gray-800"><strong>[${r.tipo}]</strong> ${r.local}</p>
            <p class="text-xs text-gray-600"><strong>Militares:</strong> ${r.militares}</p>
            <p class="text-xs text-gray-700 bg-white p-2 rounded border">${r.observacao}</p>
            ${r.foto ? `<img src="${r.foto}" class="w-full h-40 object-cover rounded mt-2"/>` : ''}
        </div>
    `).join('');
}

// --- MATERIAIS, EMPENHOS E CAUTELAS ---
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
                <td class="p-3 font-semibold ${baixado ? 'text-green-700' : 'text-yellow-600'}">${baixado ? '✅ ' + c.dataDescautela.split('-').reverse().join('/') : 'Em Cautela'}</td>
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
    db.ref('livroCautelas').set(livroCautelas);
    document.getElementById('modal-cautela').remove();
    alert("Salvo!");
}

function carregarConsumo() {
    let tabela = document.getElementById('tabela-consumo');
    if (!tabela) return;
    listaConsumo = listaConsumo.filter(item => item.qtd > 0);
    db.ref('listaConsumo').set(listaConsumo);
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
            <td class="p-3"><input type="text" value="${e.situacao || ''}" onchange="atualizarSituacaoEmpenho(${e.id}, this.value)" class="w-full p-1.5 border rounded text-xs bg-white text-amber-700"/></td>
            <td class="p-3"><button onclick="removerEmpenho(${e.id})" class="bg-red-600 text-white px-2.5 py-1 rounded text-xs">Excluir</button></td>
        </tr>
    `).join('');
}

function atualizarSituacaoEmpenho(id, novaSit) {
    let emp = listaEmpenhos.find(item => item.id === id);
    if (emp) { emp.situacao = novaSit; db.ref('listaEmpenhos').set(listaEmpenhos); }
}

function removerEmpenho(id) {
    if (confirm("Excluir empenho?")) {
        listaEmpenhos = listaEmpenhos.filter(item => item.id !== id);
        db.ref('listaEmpenhos').set(listaEmpenhos);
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
            <td class="p-3"><input type="text" value="${m.status || 'Operacional'}" onchange="atualizarStatusPermanente(${m.id}, this.value)" class="w-full p-1 border rounded text-xs"/></td>
            <td class="p-3"><button onclick="removerPermanente(${m.id})" class="bg-red-600 text-white px-2.5 py-1 rounded text-xs">Excluir</button></td>
        </tr>
    `).join('');
}

function atualizarStatusPermanente(id, status) {
    let m = listaPermanentes.find(item => item.id === id);
    if (m) { m.status = status; db.ref('listaPermanentes').set(listaPermanentes); }
}

function removerPermanente(id) {
    if (confirm("Excluir permanente?")) {
        listaPermanentes = listaPermanentes.filter(item => item.id !== id);
        db.ref('listaPermanentes').set(listaPermanentes);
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
                    <input type="text" id="mat-status" placeholder="Status (Ex: Operacional)" class="w-full p-2 border rounded text-sm hidden"/>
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
        db.ref('listaEmpenhos').set(listaEmpenhos);
    } else {
        let nome = document.getElementById('mat-nome').value.trim();
        let qtd = parseInt(document.getElementById('mat-qtd').value);
        let status = document.getElementById('mat-status').value.trim() || 'Operacional';
        if (!nome || isNaN(qtd)) { alert("Preencha tudo."); return; }
        if (tipo === 'consumo') {
            listaConsumo.push({ id: Date.now(), nome, qtd });
            db.ref('listaConsumo').set(listaConsumo);
        } else {
            listaPermanentes.push({ id: Date.now(), nome, qtd, status });
            db.ref('listaPermanentes').set(listaPermanentes);
        }
    }
    document.getElementById('modal-add-mat').remove();
}

window.onload = function() {
    atualizarTopoLogin();
    carregarMissoes();
};