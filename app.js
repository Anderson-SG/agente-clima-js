const lista = document.getElementById("mensagens");
const formulario = document.getElementById("formulario");
const campo = document.getElementById("pergunta");
const botao = document.getElementById("enviar");

function formatarSelo(item) {
  const cidade = item.args?.cidade ?? "";
  const cabecalho = `${item.nome}("${cidade}")`;
  if (item.resultado?.erro) {
    return `${cabecalho} · erro`;
  }
  const temp = item.resultado?.temperatura_c;
  if (temp !== undefined) {
    return `${cabecalho} · ${temp} °C`;
  }
  return cabecalho;
}

function adicionarBalao(tipo, texto, ferramentas = []) {
  const artigo = document.createElement("article");
  artigo.className = `balao ${tipo}`;

  if (ferramentas.length) {
    const selos = document.createElement("div");
    selos.className = "selos";
    for (const item of ferramentas) {
      const selo = document.createElement("span");
      const classe = item.resultado?.erro ? "selo erro" : "selo";
      selo.className = classe;
      selo.textContent = formatarSelo(item);
      selos.append(selo);
    }
    artigo.append(selos);
  }

  const paragrafo = document.createElement("p");
  paragrafo.textContent = texto.trim();
  artigo.append(paragrafo);
  lista.append(artigo);
  lista.scrollTop = lista.scrollHeight;
  return artigo;
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const pergunta = campo.value.trim();
  if (!pergunta) return;

  adicionarBalao("usuario", pergunta);
  campo.value = "";
  campo.disabled = true;
  botao.disabled = true;
  const aviso = adicionarBalao("agente aguardando", "Consultando...");

  try {
    const resposta = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pergunta }),
    });
    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(dados.erro || `Erro HTTP ${resposta.status}`);
    }
    aviso.remove();
    adicionarBalao("agente", dados.texto, dados.ferramentas || []);
  } catch (erro) {
    aviso.remove();
    adicionarBalao("agente", `Erro: ${erro.message}`);
  } finally {
    campo.disabled = false;
    botao.disabled = false;
    campo.focus();
  }
});
