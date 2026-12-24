import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { perguntar } from "./agente.js";

const PORTA = Number(process.env.PORT) || 3000;
const LIMITE_BYTES = 16_384;

const ARQUIVOS = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/estilo.css": ["estilo.css", "text/css; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
};

function enviarJson(res, status, dados) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(dados));
}

async function lerJson(req) {
  const pedacos = [];
  let total = 0;
  for await (const pedaco of req) {
    total += pedaco.length;
    if (total > LIMITE_BYTES) {
      throw new Error("Corpo da requisição grande demais.");
    }
    pedacos.push(pedaco);
  }
  const texto = Buffer.concat(pedacos).toString("utf8");
  return JSON.parse(texto || "{}");
}

const servidor = createServer(async (req, res) => {
  const { pathname } = new URL(req.url || "/", "http://localhost");

  if (req.method === "GET" && Object.hasOwn(ARQUIVOS, pathname)) {
    const [nome, tipo] = ARQUIVOS[pathname];
    const conteudo = await readFile(new URL(nome, import.meta.url));
    res.writeHead(200, { "Content-Type": tipo });
    return res.end(conteudo);
  }

  if (req.method === "POST" && pathname === "/api/chat") {
    let dados;
    try {
      dados = await lerJson(req);
    } catch {
      return enviarJson(res, 400, { erro: "JSON inválido." });
    }

    const pergunta = String(dados?.pergunta || "").trim();
    if (!pergunta) {
      return enviarJson(res, 400, { erro: "Envie uma pergunta." });
    }

    try {
      const resultado = await perguntar(pergunta);
      return enviarJson(res, 200, resultado);
    } catch (erro) {
      console.error("[erro]", erro.message);
      return enviarJson(res, 500, {
        erro: "Não foi possível consultar o agente agora.",
      });
    }
  }

  enviarJson(res, 404, { erro: "Rota não encontrada." });
});

servidor.listen(PORTA, () => {
  console.log(`Servidor no ar em http://localhost:${PORTA}`);
});
