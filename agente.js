import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

// Carrega o .env local se existir (sem sobrescrever o ambiente)
if (existsSync(".env")) {
  process.loadEnvFile();
}

const MODELO = "gemini-3.5-flash-lite";

const INSTRUCAO = [
  "Você é um assistente de clima em português do Brasil.",
  "Use buscar_clima sempre que precisarem do tempo atual.",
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

export async function perguntar(pergunta) {
  const resposta = await ai.models.generateContent({
    model: MODELO,
    contents: pergunta,
    config: {
      systemInstruction: INSTRUCAO,
      temperature: 0,
      tools: [{ functionDeclarations: [ferramentaClima] }],
    },
  });

  if (resposta.functionCalls?.length) {
    return { tipo: "ferramenta", chamadas: resposta.functionCalls };
  }
  return { tipo: "texto", texto: resposta.text };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pergunta = process.argv[2] || "Como tá o tempo em Curitiba?";
  const resultado = await perguntar(pergunta);

  if (resultado.tipo === "ferramenta") {
    console.log("Gemini pediu ferramenta:");
    console.log(JSON.stringify(resultado.chamadas, null, 2));
  } else {
    console.log("Gemini respondeu direto:");
    console.log(resultado.texto);
  }
}
