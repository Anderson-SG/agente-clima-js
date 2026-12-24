# agente-clima-js

Aula em vídeo: [Agente de IA de clima em JavaScript puro com Node e Gemini](https://youtu.be/X_fM46WQQUU)

Agente de IA do zero em JavaScript puro (ES Modules, sem framework) com interface de conversa local em `http://localhost:3000`.

## O que o projeto faz

Você envia uma pergunta sobre o tempo na tela do navegador. O front-end faz um `POST /api/chat` para o servidor Node.js, que mantém a chave `GEMINI_API_KEY` protegida no backend e executa um laço `while` (com limite de 5 voltas) entre o modelo `gemini-3.5-flash-lite` (temperatura `0`) e a ferramenta `buscar_clima`.

Quando precisa de dados reais do clima atual, o modelo solicita a execução de `buscar_clima` informando a cidade. A função consulta as APIs públicas da Open-Meteo (Geocoding e Forecast), sem chave de API, usando o `fetch` nativo do Node.js. Se a API retornar erro (por exemplo, cidade não encontrada), o erro volta como JSON para o modelo responder sem derrubar o agente.

Na tela, a resposta final aparece junto dos selos das ferramentas chamadas (nome da ferramenta, cidade consultada e temperatura em °C ou indicação de erro). Cada envio na interface é independente: o servidor recebe apenas `{ pergunta }`, sem histórico entre mensagens anteriores.

## Arquivos do projeto

- `clima.js`: consulta latitude/longitude e dados atuais (temperatura, sensação térmica, umidade, chuva e vento) na Open-Meteo.
- `agente.js`: configura o cliente `@google/genai`, declara a ferramenta `buscar_clima` e executa o laço do agente.
- `servidor.js`: servidor HTTP com `node:http` que entrega os arquivos estáticos e expõe `POST /api/chat`.
- `index.html`, `app.js`, `estilo.css`: interface de conversa no navegador.
- `.env.example`: modelo das variáveis de ambiente.
- `package.json`: define `"type": "module"` e a dependência `@google/genai` (`3.12.0`).

## Requisitos

- Node.js 24 ou superior (com `npm`, `fetch` nativo e `process.loadEnvFile()`).
- Chave da API do Gemini na variável de ambiente `GEMINI_API_KEY`.
- Navegador moderno e terminal para testar o servidor local.

## Variáveis de ambiente

Copie `.env.example` para `.env` e informe sua chave:

```bash
cp .env.example .env
```

Conteúdo de `.env`:

```env
GEMINI_API_KEY=sua_chave_aqui
```

O `agente.js` carrega o arquivo `.env` automaticamente quando ele existe na pasta do projeto (`process.loadEnvFile()`), sem sobrescrever variáveis já definidas no ambiente.

Variáveis reconhecidas:

- `GEMINI_API_KEY` (obrigatória para rodar `agente.js` e `POST /api/chat`): chave da API do Gemini lida automaticamente pelo SDK `@google/genai`.
- `PORT` (opcional): porta HTTP usada por `servidor.js`. Padrão: `3000`.

## Como rodar

Instale as dependências:

```bash
npm install
```

Teste apenas a busca na Open-Meteo (não precisa de chave):

```bash
node clima.js "São Paulo"
node clima.js "Recife"
```

Teste o agente pelo terminal (precisa de `GEMINI_API_KEY`):

```bash
node agente.js "Como tá o tempo em Curitiba?"
node agente.js "Qual é a capital do Paraná?"
node agente.js "Como tá o tempo em Narnia999?"
node agente.js "Compare o tempo agora em Curitiba e Recife"
```

Suba o servidor local e acesse `http://localhost:3000`:

```bash
node servidor.js
```

Com o servidor no ar, você também pode testar a rota de chat pelo terminal:

```bash
curl -sS -X POST http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"pergunta":"Qual é a capital do Paraná?"}'
```

Sem argumento de linha de comando, `clima.js` consulta `"São Paulo"` e `agente.js` pergunta `"Como tá o tempo em Curitiba?"`.

## Passos da aula

Cada passo abaixo corresponde a um commit neste repositório.

1. **Buscar clima real na Open-Meteo**
   Cria `clima.js` usando o `fetch` nativo do Node para achar latitude e longitude na Geocoding API e consultar temperatura, sensação térmica, umidade, chuva e vento atuais na Forecast API, sem chave. Conceito: API HTTP e ferramenta como função JS que devolve JSON limpo. Teste: `node clima.js "São Paulo"` e `node clima.js "Recife"`.

2. **Fazer o Gemini pedir a ferramenta**
   Instala `@google/genai`, cria `agente.js` com `gemini-3.5-flash-lite` (temperatura `0`) e declara a ferramenta `buscar_clima` com JSON Schema para o modelo decidir quando consultar o tempo. Conceito: function calling, em que o LLM não acessa a internet nem roda código, mas devolve um pedido estruturado com a função e os argumentos. Teste: `node agente.js "Como tá o tempo em Curitiba?"` e `node agente.js "Qual é a capital do Paraná?"`.

3. **Fechar o laço do agente e tratar erro**
   Coloca a conversa em um `while` com limite de voltas (`MAX_VOLTAS = 5`) para executar a ferramenta e devolver `functionResponse` ao Gemini, tratando falhas de cidade inexistente como `{ erro }` em JSON sem derrubar o agente. Conceito: laço agêntico e resiliência. Teste: `node clima.js "Narnia999"`, `node agente.js "Como tá o tempo em Narnia999?"` e `node agente.js "Compare o tempo agora em Curitiba e Recife"`.

4. **Criar a tela de conversa no navegador**
   Cria `servidor.js` com `node:http` na porta `3000` (configurável via `PORT`), expõe `POST /api/chat` e serve `index.html`, `estilo.css` e `app.js`, mantendo a `GEMINI_API_KEY` protegida no servidor. Conceito: cliente-servidor e segurança de chave. Teste: subir `node servidor.js`, abrir `http://localhost:3000` e enviar uma pergunta de clima, além de testar `POST /api/chat` via `curl`.
