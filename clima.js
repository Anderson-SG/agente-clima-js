import { fileURLToPath } from "node:url";

const URL_GEO = "https://geocoding-api.open-meteo.com/v1/search";
const URL_CLIMA = "https://api.open-meteo.com/v1/forecast";

async function buscarJson(url) {
  const resposta = await fetch(url);
  if (!resposta.ok) {
    throw new Error(`Erro HTTP ${resposta.status} na Open-Meteo`);
  }
  return resposta.json();
}

export async function buscarClima(cidade) {
  const paramsGeo = new URLSearchParams({
    name: cidade,
    count: "1",
    language: "pt",
  });
  const dadosGeo = await buscarJson(`${URL_GEO}?${paramsGeo}`);
  const local = dadosGeo.results?.[0];
  if (!local) {
    throw new Error(`Cidade não encontrada: ${cidade}`);
  }

  const paramsClima = new URLSearchParams({
    latitude: String(local.latitude),
    longitude: String(local.longitude),
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation",
      "wind_speed_10m",
    ].join(","),
    timezone: "auto",
  });
  const dadosClima = await buscarJson(`${URL_CLIMA}?${paramsClima}`);
  const atual = dadosClima.current;

  return {
    cidade: local.name,
    estado: local.admin1 || "",
    pais: local.country || "",
    temperatura_c: atual.temperature_2m,
    sensacao_c: atual.apparent_temperature,
    umidade_pct: atual.relative_humidity_2m,
    chuva_mm: atual.precipitation,
    vento_kmh: atual.wind_speed_10m,
    horario_local: atual.time,
  };
}

// Só roda o teste de terminal quando este arquivo é chamado direto
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cidade = process.argv[2] || "São Paulo";
  const clima = await buscarClima(cidade);
  console.log(JSON.stringify(clima, null, 2));
}
