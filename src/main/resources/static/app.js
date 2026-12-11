// ============================================================
// 1) ATALHO PARA ACHAR ELEMENTOS DA PÁGINA
// ============================================================
// document.getElementById("msg") acha o elemento do HTML que tem id="msg".
// Vamos usar isso muitas vezes, então criamos o atalho porId("msg").
// "const" = variável que não será reatribuída.
// "(id) => ..." é uma função curta (arrow function): recebe o id e devolve o elemento.
const porId = (id) => document.getElementById(id);


// ============================================================
// 2) MOSTRAR MENSAGENS PARA O USUÁRIO
// ============================================================
// Escreve um texto no <p id="msg"> do HTML.
// "ok = false" é um valor padrão: se você não passar o 2º argumento, vale false.
function mostrarMensagem(texto, ok = false) {
    const msg = porId("msg");
    msg.textContent = texto;                    // troca o texto que aparece na tela
    msg.className = ok ? "msg ok" : "msg erro"; // classe CSS: verde se ok, vermelho se erro
}


// ============================================================
// 3) TROCAR ENTRE AS ABAS "ENTRAR" E "CADASTRO"
// ============================================================
function trocarAba(aba) {
    const entrar = aba === "entrar"; // true se a aba pedida for "entrar", senão false

    // O atributo "hidden" do HTML esconde o elemento.
    // Se for a aba "entrar": esconde o cadastro e mostra o entrar (e o contrário).
    porId("form-entrar").hidden = !entrar;
    porId("form-cadastro").hidden = entrar;

    // classList.toggle("active", condicao): liga a classe "active" se a condição
    // for true e desliga se for false. O CSS usa isso para destacar a aba atual.
    porId("tab-entrar").classList.toggle("active", entrar);
    porId("tab-cadastro").classList.toggle("active", !entrar);

    mostrarMensagem(""); // limpa qualquer mensagem antiga ao trocar de aba
}

// addEventListener("click", função): "quando clicarem neste botão, execute isto".
// O JS fica "escutando" o clique; a função só roda quando ele acontece.
porId("tab-entrar").addEventListener("click", () => trocarAba("entrar"));
porId("tab-cadastro").addEventListener("click", () => trocarAba("cadastro"));


// ============================================================
// 4) MONTAR O CABEÇALHO DO HTTP BASIC
// ============================================================
// O HTTP Basic junta "email:senha" e converte para Base64 com btoa().
// Resultado parecido com: "Basic ZW1haWw6c2VuaGE=".
// ATENÇÃO: Base64 NÃO é criptografia, qualquer um decodifica.
// Por isso o Basic só é seguro com HTTPS (o Render já fornece).
function cabecalhoBasic(email, senha) {
    return "Basic " + btoa(email + ":" + senha);
}


// ============================================================
// 5) LOGIN
// ============================================================
// "async" permite usar "await" dentro da função.
// "await" espera a resposta do servidor sem travar a página.
async function entrar(email, senha) {

    // fetch faz uma requisição HTTP. Aqui: GET /candidaturas com o cabeçalho
    // Authorization. Usamos essa rota só para TESTAR as credenciais, já que
    // a API não tem um endpoint /login.
    const resposta = await fetch("/candidaturas", {
        headers: { Authorization: cabecalhoBasic(email, senha) },
    });

    // 401 = credenciais inválidas. Mostramos o erro e paramos (return).
    if (resposta.status === 401) {
        mostrarMensagem("E-mail ou senha inválidos.");
        return;

    }

    // resposta.ok é true para status 200 a 299. Se não for, algo inesperado ocorreu.
    if (!resposta.ok) {
        mostrarMensagem("Erro inesperado (" + resposta.status + ").");
        return;
    }

    // Login válido. Guardamos o cabeçalho no sessionStorage, uma "gaveta" do
    // navegador que dura só enquanto a aba estiver aberta. As próximas chamadas
    // (listar, criar...) reaproveitam esse login.
    sessionStorage.setItem("auth", cabecalhoBasic(email, senha));
    sessionStorage.setItem("email", email);

    mostrarApp(); // troca a tela de login pela tela do app
}
async function carregarCandidaturas(){
        const resposta = await api ("/candidaturas");
        if (!resposta.ok){
            return
        }
        const candidaturas = await resposta.json();
        const lista = porId("lista");
        lista.replaceChildren();
        porId("vazio").hidden = candidaturas.length >0;
        candidaturas.forEach((c) => lista.appendChild(criarItem(c)));
}

// ============================================================
// 6) TROCAR DE TELA: LOGIN -> APP
// ============================================================
function mostrarApp() {
    porId("auth").hidden = true;  // esconde a seção de login/cadastro
    porId("app").hidden = false;  // mostra a seção da lista de candidaturas
    porId("usuario").textContent = sessionStorage.getItem("email");
    carregarCandidaturas();//busca a lista na API assim que a tela aparece
}


// ============================================================
// 7) ENVIO DO FORMULÁRIO DE LOGIN
// ============================================================
// O evento "submit" dispara quando clicam em "Entrar" ou apertam Enter.
// O parâmetro "e" é o objeto do evento.
porId("form-entrar").addEventListener("submit", async (e) => {
    // Por padrão o navegador recarrega a página ao enviar um formulário.
    // preventDefault() cancela isso, para o nosso JS tratar o envio.
    e.preventDefault();

    // .value lê o que o usuário digitou no campo.
    await entrar(porId("entrar-email").value, porId("entrar-senha").value);
});


// ============================================================
// 8) ENVIO DO FORMULÁRIO DE CADASTRO
// ============================================================
porId("form-cadastro").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = porId("cadastro-email").value;
    const senha = porId("cadastro-senha").value;

    // POST /auth/register enviando um JSON no corpo da requisição.
    const resposta = await fetch("/auth/register", {
        method: "POST",
        // Avisa ao servidor que o corpo é JSON (o Spring precisa disso para converter).
        headers: { "Content-Type": "application/json" },
        // JSON.stringify transforma o objeto JS em texto JSON.
        // { email, senha } é atalho para { email: email, senha: senha }.
        // Os NOMES precisam bater com os campos da sua classe de cadastro no Java.
        body: JSON.stringify({ email, senha }),
    });

    // Tratamos cada status que a API devolve:
    if (resposta.status === 201) {          // 201 Created = conta criada
        mostrarMensagem("Conta criada! Entrando...", true);
        await entrar(email, senha);
    } else if (resposta.status === 409) {   // 409 Conflict = e-mail já existe
        mostrarMensagem("Esse e-mail já está cadastrado.");
    } else if (resposta.status === 400) {   // 400 = dados inválidos (validação do @Valid)
        mostrarMensagem("Use um e-mail válido e senha com pelo menos 8 caracteres.");
    } else {                                // qualquer outro status inesperado
        mostrarMensagem("Não foi possível cadastrar (" + resposta.status + ").");
    }
});




// ============================================================
// 10) CHAMADA À API JÁ AUTENTICADA
// ============================================================
// Todas as chamadas do app (listar, criar, editar, excluir) precisam do
// cabeçalho Authorization e do Content-Type. Em vez de repetir isso em cada
// fetch, centralizamos aqui (princípio DRY: don't repeat yourself).
// "...opções" (‘spread’) copia method/body que vierem de fora para dentro do objeto.
async function api(url, opcoes = {}) {
    const resposta = await fetch(url, {
        ...opcoes,
        headers: {
            "Content-Type": "application/json",
            Authorization: sessionStorage.getItem("auth"),
        },
    });
    // 401 no meio do uso = credencial inválida/expirada: volta para o login.
    if (resposta.status === 401) {
        sair();
    }

    return resposta;
}

// ============================================================
// 11) SAIR (LOGOUT)
// ============================================================
// Como não há sessão no servidor (API stateless), "sair" é só esquecer
// as credenciais no navegador e voltar para a tela de login.
function sair() {
    sessionStorage.clear();
    porId("app").hidden = true;
    porId("auth").hidden = false;
    mostrarMensagem("");
}

// Quando clicarem no botão "Sair" do HTML, executa a função acima.
porId("btn-sair").addEventListener("click", sair);




// ============================================================
// 13) MONTAR UM ITEM DA LISTA (UMA CANDIDATURA NA TELA)
// ============================================================
// Usamos createElement + textContent em vez de innerHTML de propósito:
// textContent trata o texto como TEXTO PURO. Se alguém cadastrar uma empresa
// chamada "<script>...</script>", ela aparece escrita na tela, sem executar.
// Com innerHTML isso viraria um ataque XSS.

// Lista com os status possíveis. Precisam ser IGUAIS aos do enum Java
// (ENVIADA, ENTREVISTA, RECUSADA, OFERTA), senão a API recusa o valor.
const STATUS = ["ENVIADA", "ENTREVISTA", "RECUSADA", "OFERTA"];

// Recebe UMA candidatura (c) vinda da API e devolve o <li> pronto para a lista.
// "c" é um objeto assim: { id: 1, empresa: "...", vaga: "...", link: "...", status: "ENVIADA" }
function criarItem(c) {
    // Cria um elemento <li> na memória (ainda não aparece na tela).
    const li = document.createElement("li");

    // <strong> = texto em negrito, com o nome da empresa.
    const titulo = document.createElement("strong");
    titulo.textContent = c.empresa;

    // <span> = trecho de texto neutro, com " — " na frente para separar da empresa.
    const vaga = document.createElement("span");
    vaga.textContent = " — " + c.vaga;

    // append coloca os dois dentro do <li>, na ordem: empresa, depois vaga.
    li.append(titulo, vaga);

    // O link é opcional. Só criamos se existir (c.link) E começar com http:// ou https://.
    // A expressão /^https?:\/\//i é uma regex: ^ = início do texto, "s?" = o "s" é
    // opcional, "i" = ignora maiúsculas. Isso bloqueia links "javascript:..." maliciosos.
    if (c.link && /^https?:\/\//i.test(c.link)) {
        const a = document.createElement("a");  // <a> = link clicável
        a.href = c.link;                        // para onde o link aponta
        a.textContent = "ver vaga";             // texto que aparece na tela
        a.target = "_blank";                    // abre em nova aba
        a.rel = "noopener noreferrer";          // segurança: a nova aba não controla a sua
        li.append(" ", a);                      // " " dá um espaço antes do link
    }

    // <select> = caixa de seleção (dropdown) para trocar o status.
    const select = document.createElement("select");

    // Para cada status da lista, cria uma <option> (uma linha do dropdown).
    STATUS.forEach((s) => {
        const opcao = document.createElement("option");
        opcao.value = s;                    // valor interno enviado para a API
        opcao.textContent = s;              // texto visível no dropdown
        opcao.selected = s === c.status;    // true só para o status atual: ele já vem marcado
        select.appendChild(opcao);          // coloca a opção dentro do <select>
    });

    // Evento "change": dispara quando o usuário escolhe outro status.
    // Chama mudarStatus passando a candidatura inteira (c) e o novo valor escolhido.
    select.addEventListener("change", () => mudarStatus(c, select.value));

    // Botão de excluir. type="button" evita que ele se comporte como "enviar formulário".
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Excluir";
    // Ao clicar, chama excluir passando só o id (basta para o DELETE /candidaturas/{id}).
    botao.addEventListener("click", () => excluir(c.id));

    // Monta o resto do <li> e devolve. Os " " são espaços entre os elementos.
    li.append(" ", select, " ", botao);
    return li;
}


// ============================================================
// 14) CRIAR CANDIDATURA (FORMULÁRIO "NOVA CANDIDATURA")
// ============================================================
// "submit" dispara ao clicar em Adicionar ou apertar Enter nos campos.
// A função é async porque dentro dela usamos await (esperar a API).
porId("form-candidatura").addEventListener("submit", async (e) => {
    e.preventDefault(); // impede o navegador de recarregar a página

    // .trim() remove espaços do começo e do fim do que foi digitado.
    const link = porId("cand-link").value.trim();

    // POST /candidaturas com o JSON da nova candidatura.
    // Usamos nossa função api(), que já coloca Authorization e Content-Type.
    const resposta = await api("/candidaturas", {
        method: "POST",
        // JSON.stringify transforma o objeto JS em texto JSON para o corpo da requisição.
        body: JSON.stringify({
            empresa: porId("cand-empresa").value,
            vaga: porId("cand-vaga").value,
            // Operador ternário: se o link estiver vazio, envia null; senão, o texto.
            // (se enviássemos "", o banco guardaria uma string vazia em vez de "sem link")
            link: link === "" ? null : link,
        }),
    });

    if (resposta.ok) {
        porId("form-candidatura").reset(); // limpa os campos do formulário
        await carregarCandidaturas();            // busca a lista de novo e redesenha na tela
    } else {
        // Se a API recusou (ex.: 400 por campo vazio), avisa com o número do status.
        alert("Não foi possível salvar (" + resposta.status + ").");
    }
});


// ============================================================
// 15) MUDAR STATUS (PUT) E EXCLUIR (DELETE)
// ============================================================
// PUT = atualizar uma candidatura que já existe.
// Recebe a candidatura atual (c) e o status novo escolhido no dropdown.
async function mudarStatus(c, novoStatus) {
    // "/candidaturas/" + c.id monta a URL, ex.: /candidaturas/7
    const resposta = await api("/candidaturas/" + c.id, {
        method: "PUT",
        // Reenviamos os dados atuais e trocamos só o status. Mandamos o objeto
        // completo porque o PUT, por definição, substitui o recurso inteiro.
        body: JSON.stringify({
            empresa: c.empresa,
            vaga: c.vaga,
            link: c.link,
            status: novoStatus,
        }),
    });
    if (!resposta.ok) {
        alert("Não foi possível atualizar (" + resposta.status + ").");
    }
    // Recarrega a lista mesmo se deu erro: assim o dropdown volta ao valor real do servidor.
    await carregarCandidaturas();
}

// DELETE = apagar uma candidatura pelo id.
async function excluir(id) {
    // confirm() abre a caixinha "OK / Cancelar" do navegador e devolve true ou false.
    // O "!" inverte: se o usuário cancelou, sai da função sem apagar nada (return).
    if (!confirm("Excluir esta candidatura?")) {
        return;
    }
    // DELETE não precisa de corpo, só da URL com o id.
    const resposta = await api("/candidaturas/" + id, { method: "DELETE" });
    if (!resposta.ok) {
        alert("Não foi possível excluir (" + resposta.status + ").");
    }
    await carregarCandidaturas(); // atualiza a lista para o item sumir da tela
}


// ============================================================
// 9) MANTER LOGADO AO RECARREGAR A PÁGINA
// ============================================================
// Este trecho roda quando a página carrega. Se já existe um login guardado
// no sessionStorage, pula direto para a tela do app.
if (sessionStorage.getItem("auth")) {
    mostrarApp();
}