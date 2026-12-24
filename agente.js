import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import { buscarClima } from "./clima.js";

// Carrega o .env local se existir (sem sobrescrever o ambiente)
if (existsSync(".env")) {
  process.loadEnvFile();
}

const MODELO = "gemini-3.5-flash-lite";
const MAX_VOLTAS = 5;

const INSTRUCAO = [
  "Você é um assistente de clima em português do Brasil.",
  "Use buscar_clima sempre que precisarem do tempo atual.",
  "Se a ferramenta retornar erro, avise sem inventar dados.",
  "Para outras perguntas, responda direto sem ferramentas.",
].join(" ");

const ferramentaClima = {
  name: "buscar_clima",
  description: "Consulta o clima atual de uma cidade pelo nome.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      cidade: {
        type: Type.STRING,
        description: "Nome da cidade, ex: Curitiba ou São Paulo",
      },
    },
    required: ["cidade"],
  },
};

// Lê GEMINI_API_KEY automaticamente da variável de ambiente
const ai = new GoogleGenAI({});

async function executarFerramenta(nome, args) {
  if (nome !== "buscar_clima") {
    return { erro: `Ferramenta desconhecida: ${nome}` };
  }
  try {
    return await buscarClima(args?.cidade ?? "");
  } catch (erro) {
    return { erro: erro.message };
  }
}

export async function perguntar(pergunta) {
  const mensagens = [{ role: "user", parts: [{ text: pergunta }] }];
  const ferramentas = [];
  let voltas = 0;

  while (voltas < MAX_VOLTAS) {
    voltas += 1;
    const resposta = await ai.models.generateContent({
      model: MODELO,
      contents: mensagens,
      config: {
        systemInstruction: INSTRUCAO,
        temperature: 0,
        tools: [{ functionDeclarations: [ferramentaClima] }],
      },
    });

    const chamadas = resposta.functionCalls;
    if (!chamadas?.length) {
      return { texto: resposta.text || "", ferramentas };
    }

    // Mantém o turno original do modelo no histórico
    const turnoModelo = resposta.candidates?.[0]?.content;
    if (turnoModelo) mensagens.push(turnoModelo);

    const partes = [];
    for (const { name, args, id } of chamadas) {
      const resultado = await executarFerramenta(name, args);
      ferramentas.push({ nome: name, args, resultado });
      const respostaFn = { name, response: resultado };
      if (id) respostaFn.id = id;
      partes.push({ functionResponse: respostaFn });
    }
    mensagens.push({ role: "user", parts: partes });
  }

  return { texto: "Limite de passos do agente atingido.", ferramentas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pergunta = process.argv[2] || "Como tá o tempo em Curitiba?";
  const { texto, ferramentas } = await perguntar(pergunta);

  for (const item of ferramentas) {
    const status = item.resultado.erro ? "erro" : "ok";
    const args = JSON.stringify(item.args);
    console.log(`[ferramenta] ${item.nome}(${args}) -> ${status}`);
  }
  if (ferramentas.length) console.log("");
  console.log(texto);
}
