import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

// =========================================================================
// MANTENHA O SEU OBJETO firebaseConfig REAL AQUI
// =========================================================================
const firebaseConfig = {
    apiKey: "AIzaSyDPP26Dl093EeijK9YrhXKxQyrP26fvmeA",
    authDomain: "gerenciador-tarefas-web.firebaseapp.com",
    projectId: "gerenciador-tarefas-web",
    storageBucket: "gerenciador-tarefas-web.firebasestorage.app",
    messagingSenderId: "318110194186",
    appId: "1:318110194186:web:878c26f4de45c2b3495df3"
  };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let usuarioAtual = null;
let tarefaEmEdicaoId = null;

// Referências do Tema (Modo Claro / Escuro)
const btnThemeToggle = document.getElementById("btn-theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");

// Referências da Autenticação
const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const userInfo = document.getElementById("user-info");
const userEmail = document.getElementById("user-email");
const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email");
const senhaInput = document.getElementById("senha");
const btnRegister = document.getElementById("btn-register");
const btnLogout = document.getElementById("btn-logout");
const authMessage = document.getElementById("auth-message");

// Referências do Formulário de Tarefas
const formTitle = document.getElementById("form-title");
const taskForm = document.getElementById("task-form");
const tituloInput = document.getElementById("titulo");
const descricaoInput = document.getElementById("descricao");
const prioridadeInput = document.getElementById("prioridade");
const btnSubmitTask = document.getElementById("btn-submit-task");
const btnCancelEdit = document.getElementById("btn-cancel-edit");
const taskMessage = document.getElementById("task-message");
const taskList = document.getElementById("task-list");
const tasksCounter = document.getElementById("tasks-counter");

// Referências dos Filtros
const filterStatus = document.getElementById("filter-status");
const filterPrioridade = document.getElementById("filter-prioridade");
const btnClearFilters = document.getElementById("btn-clear-filters");
const statusTabs = document.querySelectorAll(".tab-btn");

// =========================================================================
// ALTERNÂNCIA DE MODO CLARO / ESCURO
// =========================================================================
function aplicarTema(tema) {
    const isDark = tema === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    localStorage.setItem("tema_tarefas", isDark ? "dark" : "light");

    if (isDark) {
        themeLabel.textContent = "Modo claro";
        themeIcon.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
        `;
    } else {
        themeLabel.textContent = "Modo escuro";
        themeIcon.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
        `;
    }
}

// Carrega o tema salvo anteriormente (ou claro por padrão)
aplicarTema(localStorage.getItem("tema_tarefas") || "light");

btnThemeToggle.addEventListener("click", () => {
    const temaAtual = document.documentElement.getAttribute("data-theme");
    aplicarTema(temaAtual === "dark" ? "light" : "dark");
});

// =========================================================================
// FUNÇÕES AUXILIARES
// =========================================================================
function mostrarMensagem(elemento, texto, isErro = false) {
    elemento.textContent = texto;
    elemento.classList.remove("sucesso", "erro");
    if (texto) {
        elemento.classList.add(isErro ? "erro" : "sucesso");
    }
}

function traduzirErro(codigo) {
    switch (codigo) {
        case "auth/invalid-email":
            return "E-mail inválido.";
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential":
            return "E-mail ou senha incorretos.";
        case "auth/email-already-in-use":
            return "Este e-mail já está cadastrado.";
        case "auth/weak-password":
            return "A senha deve ter pelo menos 6 caracteres.";
        default:
            return "Erro na autenticação: " + codigo;
    }
}

function formatarData(dataSql) {
    if (!dataSql) return "";
    const partes = dataSql.split(" ")[0].split("-");
    if (partes.length !== 3) return dataSql;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarNomePrioridade(prioridade) {
    const mapa = { alta: "Alta", media: "Média", baixa: "Baixa" };
    return mapa[prioridade] || prioridade;
}

function atualizarAbasStatus(statusSelecionado) {
    filterStatus.value = statusSelecionado;
    statusTabs.forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.status === statusSelecionado);
    });
}

// =========================================================================
// AUTENTICAÇÃO (FIREBASE)
// =========================================================================
btnRegister.addEventListener("click", async () => {
    if (!authForm.reportValidity()) return;

    try {
        mostrarMensagem(authMessage, "Criando conta...");
        await createUserWithEmailAndPassword(auth, emailInput.value.trim(), senhaInput.value);
        authForm.reset();
        mostrarMensagem(authMessage, "");
    } catch (erro) {
        console.error(erro);
        mostrarMensagem(authMessage, traduzirErro(erro.code), true);
    }
});

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        mostrarMensagem(authMessage, "Entrando...");
        await signInWithEmailAndPassword(auth, emailInput.value.trim(), senhaInput.value);
        authForm.reset();
        mostrarMensagem(authMessage, "");
    } catch (erro) {
        console.error(erro);
        mostrarMensagem(authMessage, traduzirErro(erro.code), true);
    }
});

btnLogout.addEventListener("click", async () => {
    try {
        await signOut(auth);
    } catch (erro) {
        console.error("Erro ao sair:", erro);
    }
});

onAuthStateChanged(auth, (user) => {
    if (user) {
        usuarioAtual = user;
        userEmail.textContent = user.email;
        userInfo.style.display = "block";
        appSection.style.display = "block";
        authSection.style.display = "none";

        carregarTarefas();
    } else {
        usuarioAtual = null;
        sairModoEdicao();
        atualizarAbasStatus("todos");
        filterPrioridade.value = "todas";
        userEmail.textContent = "";
        taskList.innerHTML = "";
        tasksCounter.textContent = "";
        userInfo.style.display = "none";
        appSection.style.display = "none";
        authSection.style.display = "flex"; 
    }
});

// =========================================================================
// CONTROLE DO MODO DE EDIÇÃO DO FORMULÁRIO
// =========================================================================
function entrarModoEdicao(tarefa) {
    tarefaEmEdicaoId = tarefa.id;
    tituloInput.value = tarefa.titulo;
    descricaoInput.value = tarefa.descricao || "";
    prioridadeInput.value = tarefa.prioridade;

    formTitle.style.display = "inline-block";
    btnSubmitTask.textContent = "Salvar";
    btnCancelEdit.style.display = "inline-block";
    mostrarMensagem(taskMessage, "");

    taskForm.scrollIntoView({ behavior: "smooth", block: "center" });
    tituloInput.focus();
}

function sairModoEdicao() {
    tarefaEmEdicaoId = null;
    taskForm.reset();
    formTitle.style.display = "none";
    btnSubmitTask.textContent = "Adicionar";
    btnCancelEdit.style.display = "none";
}

btnCancelEdit.addEventListener("click", () => {
    sairModoEdicao();
    mostrarMensagem(taskMessage, "");
});

// =========================================================================
// EVENTOS DOS FILTROS (RF05)
// =========================================================================
statusTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        atualizarAbasStatus(tab.dataset.status);
        carregarTarefas();
    });
});

filterPrioridade.addEventListener("change", () => carregarTarefas());

btnClearFilters.addEventListener("click", () => {
    atualizarAbasStatus("todos");
    filterPrioridade.value = "todas";
    carregarTarefas();
});

// =========================================================================
// LISTAR E FILTRAR TAREFAS (RF02 e RF05)
// =========================================================================
async function carregarTarefas() {
    if (!usuarioAtual) return;

    taskList.innerHTML = '<div class="empty-state">Carregando...</div>';

    try {
        const params = new URLSearchParams({
            uid_usuario: usuarioAtual.uid,
            status: filterStatus.value,
            prioridade: filterPrioridade.value
        });

        const resposta = await fetch(`api/tarefas.php?${params.toString()}`);
        const dados = await resposta.json();

        if (resposta.ok && dados.sucesso) {
            renderizarTarefas(dados.tarefas);
        } else {
            taskList.innerHTML = `<div class="empty-state">${dados.erro || "Erro ao carregar tarefas."}</div>`;
        }
    } catch (erro) {
        console.error("Erro ao listar tarefas:", erro);
        taskList.innerHTML = '<div class="empty-state">Falha de comunicação ao carregar tarefas.</div>';
    }
}

function renderizarTarefas(tarefas) {
    taskList.innerHTML = "";
    tasksCounter.textContent = tarefas.length === 1
        ? "1 tarefa"
        : `${tarefas.length} tarefas`;

    if (tarefas.length === 0) {
        const temFiltroAtivo = filterStatus.value !== "todos" || filterPrioridade.value !== "todas";
        const mensagemVazia = temFiltroAtivo
            ? "Nenhuma tarefa encontrada com esses filtros."
            : "Nenhuma tarefa por aqui. Adicione uma nova tarefa ao lado.";
        taskList.innerHTML = `<div class="empty-state">${mensagemVazia}</div>`;
        return;
    }

    tarefas.forEach((tarefa) => {
        const row = document.createElement("div");
        row.className = "task-row";
        if (tarefa.status === "concluida") {
            row.classList.add("concluida");
        }

        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = `task-check prio-${tarefa.prioridade}`;
        checkBtn.title = tarefa.status === "pendente" ? "Marcar como concluída" : "Reabrir tarefa";
        checkBtn.innerHTML = `
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
        `;
        checkBtn.addEventListener("click", () => alternarStatusTarefa(tarefa));

        const body = document.createElement("div");
        body.className = "task-body";

        const titulo = document.createElement("div");
        titulo.className = "task-title";
        titulo.textContent = tarefa.titulo;
        body.appendChild(titulo);

        if (tarefa.descricao) {
            const descricao = document.createElement("div");
            descricao.className = "task-desc";
            descricao.textContent = tarefa.descricao;
            body.appendChild(descricao);
        }

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const prioTag = document.createElement("span");
        prioTag.className = `meta-priority ${tarefa.prioridade}`;
        prioTag.innerHTML = `
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
            </svg>
            ${formatarNomePrioridade(tarefa.prioridade)}
        `;

        const dataSpan = document.createElement("span");
        dataSpan.textContent = formatarData(tarefa.criado_em);

        meta.appendChild(prioTag);
        meta.appendChild(dataSpan);
        body.appendChild(meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "icon-btn";
        btnEditar.title = "Editar tarefa";
        btnEditar.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
        `;
        btnEditar.addEventListener("click", () => entrarModoEdicao(tarefa));

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "icon-btn delete";
        btnExcluir.title = "Excluir tarefa";
        btnExcluir.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
        `;
        btnExcluir.addEventListener("click", () => excluirTarefa(tarefa.id));

        actions.appendChild(btnEditar);
        actions.appendChild(btnExcluir);

        row.appendChild(checkBtn);
        row.appendChild(body);
        row.appendChild(actions);
        taskList.appendChild(row);
    });
}

// =========================================================================
// CADASTRAR OU EDITAR TAREFA (RF01 e RF03)
// =========================================================================
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!usuarioAtual) {
        mostrarMensagem(taskMessage, "Você precisa estar logado.", true);
        return;
    }

    const estaEditando = tarefaEmEdicaoId !== null;

    const payload = {
        acao: estaEditando ? "editar" : "criar",
        id: tarefaEmEdicaoId,
        uid_usuario: usuarioAtual.uid,
        titulo: tituloInput.value.trim(),
        descricao: descricaoInput.value.trim(),
        prioridade: prioridadeInput.value
    };

    try {
        mostrarMensagem(taskMessage, estaEditando ? "Atualizando..." : "Salvando...");

        const resposta = await fetch("api/tarefas.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const dados = await resposta.json();

        if (resposta.ok && dados.sucesso) {
            mostrarMensagem(taskMessage, "");
            sairModoEdicao();
            carregarTarefas();
        } else {
            mostrarMensagem(taskMessage, dados.erro || "Erro ao salvar tarefa.", true);
        }
    } catch (erro) {
        console.error("Erro na requisição:", erro);
        mostrarMensagem(taskMessage, "Falha de comunicação com o servidor.", true);
    }
});

// =========================================================================
// CONCLUIR / REABRIR TAREFA (RF03)
// =========================================================================
async function alternarStatusTarefa(tarefa) {
    if (!usuarioAtual) return;

    const novoStatus = tarefa.status === "pendente" ? "concluida" : "pendente";

    try {
        const resposta = await fetch("api/tarefas.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                acao: "status",
                id: tarefa.id,
                uid_usuario: usuarioAtual.uid,
                status: novoStatus
            })
        });

        const dados = await resposta.json();

        if (resposta.ok && dados.sucesso) {
            carregarTarefas();
        } else {
            mostrarMensagem(taskMessage, dados.erro || "Erro ao alterar status.", true);
        }
    } catch (erro) {
        console.error("Erro ao alterar status:", erro);
        mostrarMensagem(taskMessage, "Falha de comunicação com o servidor.", true);
    }
}

// =========================================================================
// EXCLUIR TAREFA (RF03)
// =========================================================================
async function excluirTarefa(id) {
    if (!usuarioAtual) return;

    if (!confirm("Tem certeza que deseja excluir esta tarefa?")) {
        return;
    }

    try {
        const resposta = await fetch("api/tarefas.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                acao: "excluir",
                id: id,
                uid_usuario: usuarioAtual.uid
            })
        });

        const dados = await resposta.json();

        if (resposta.ok && dados.sucesso) {
            if (tarefaEmEdicaoId === id) {
                sairModoEdicao();
            }
            carregarTarefas();
        } else {
            mostrarMensagem(taskMessage, dados.erro || "Erro ao excluir tarefa.", true);
        }
    } catch (erro) {
        console.error("Erro ao excluir tarefa:", erro);
        mostrarMensagem(taskMessage, "Falha de comunicação com o servidor.", true);
    }
}