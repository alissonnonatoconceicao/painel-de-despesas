/*
 * Comunicação do front-end com a API (server/index.ts).
 * O Vite redireciona /api para o Express (ver vite.config.ts).
 */
import type {
  DadosCadastro,
  DadosDespesa,
  DadosLogin,
  Despesa,
  FiltroRelatorio,
  RelatorioDespesas,
  RespostaLogin,
  UsuarioPublico,
} from "./types.ts";

const CHAVE_TOKEN = "painelDespesas.token";
export const CAMINHO_LOGIN = "/login.html";
export const CAMINHO_PAINEL = "/";

/* ---------- Token ---------- */

export function obterToken(): string | null {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function salvarToken(token: string): void {
  localStorage.setItem(CHAVE_TOKEN, token);
}

export function removerToken(): void {
  localStorage.removeItem(CHAVE_TOKEN);
}

/* ---------- Requisição base ---------- */

export class ErroApi extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
  }
}

/* Usada quando a resposta não traz { mensagem } — normalmente a API não está rodando. */
function obterMensagemPadraoPorStatus(status: number): string {
  if (status >= 500) {
    return "Servidor da API indisponível. Reinicie o projeto com \"npm run dev\" e tente novamente.";
  }

  if (status === 404) {
    return "Rota da API não encontrada.";
  }

  return `Erro inesperado (código ${status}).`;
}

async function requisitar<TipoResposta>(caminho: string, opcoes: RequestInit = {}): Promise<TipoResposta> {
  const cabecalhos = new Headers(opcoes.headers);
  cabecalhos.set("Content-Type", "application/json");

  const token: string | null = obterToken();
  if (token) {
    cabecalhos.set("Authorization", `Bearer ${token}`);
  }

  let resposta: Response;

  try {
    resposta = await fetch(caminho, { ...opcoes, headers: cabecalhos });
  } catch {
    throw new ErroApi("Não foi possível conectar ao servidor. Ele está rodando?", 0);
  }

  if (resposta.status === 204) {
    return undefined as TipoResposta;
  }

  const corpoResposta: unknown = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    const mensagemServidor: unknown = (corpoResposta as { mensagem?: unknown } | null)?.mensagem;
    throw new ErroApi(
      typeof mensagemServidor === "string" ? mensagemServidor : obterMensagemPadraoPorStatus(resposta.status),
      resposta.status,
    );
  }

  return corpoResposta as TipoResposta;
}

/* ---------- Autenticação ---------- */

export function cadastrarUsuario(dadosCadastro: DadosCadastro): Promise<UsuarioPublico> {
  return requisitar<UsuarioPublico>("/api/auth/cadastro", {
    method: "POST",
    body: JSON.stringify(dadosCadastro),
  });
}

export function fazerLogin(dadosLogin: DadosLogin): Promise<RespostaLogin> {
  return requisitar<RespostaLogin>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(dadosLogin),
  });
}

export function buscarUsuarioLogado(): Promise<UsuarioPublico> {
  return requisitar<UsuarioPublico>("/api/auth/eu");
}

/* ---------- Despesas (CRUD) ---------- */

export function listarDespesas(): Promise<Despesa[]> {
  return requisitar<Despesa[]>("/api/despesas");
}

export function criarDespesa(dadosDespesa: DadosDespesa): Promise<Despesa> {
  return requisitar<Despesa>("/api/despesas", {
    method: "POST",
    body: JSON.stringify(dadosDespesa),
  });
}

export function editarDespesa(idDespesa: string, dadosDespesa: DadosDespesa): Promise<Despesa> {
  return requisitar<Despesa>(`/api/despesas/${encodeURIComponent(idDespesa)}`, {
    method: "PUT",
    body: JSON.stringify(dadosDespesa),
  });
}

export function excluirDespesa(idDespesa: string): Promise<void> {
  return requisitar<void>(`/api/despesas/${encodeURIComponent(idDespesa)}`, { method: "DELETE" });
}

export function gerarRelatorio(filtro: FiltroRelatorio): Promise<RelatorioDespesas> {
  const parametros = new URLSearchParams();

  if (filtro.categoria) parametros.set("categoria", filtro.categoria);
  if (filtro.dataInicio) parametros.set("dataInicio", filtro.dataInicio);
  if (filtro.dataFim) parametros.set("dataFim", filtro.dataFim);

  return requisitar<RelatorioDespesas>(`/api/despesas/relatorio?${parametros.toString()}`);
}
