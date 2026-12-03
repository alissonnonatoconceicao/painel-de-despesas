/*
 * Banco de dados TEMPORÁRIO em arquivo JSON.
 *
 * Todas as leituras/escritas passam por este arquivo. Quando o MySQL for
 * conectado, basta reescrever as funções exportadas abaixo mantendo as mesmas
 * assinaturas — as rotas não precisam mudar.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import type { BancoDeDados, DadosDespesa, Despesa, Usuario } from "../src/types.ts";

const PASTA_SERVIDOR: string = dirname(fileURLToPath(import.meta.url));
const CAMINHO_BANCO: string = join(PASTA_SERVIDOR, "dados", "banco.json");

const BANCO_VAZIO: BancoDeDados = { usuarios: [], despesas: [] };

function garantirArquivoBanco(): void {
  if (existsSync(CAMINHO_BANCO)) {
    return;
  }

  mkdirSync(dirname(CAMINHO_BANCO), { recursive: true });
  writeFileSync(CAMINHO_BANCO, JSON.stringify(BANCO_VAZIO, null, 2), "utf-8");
}

function lerBanco(): BancoDeDados {
  garantirArquivoBanco();
  const conteudoArquivo: string = readFileSync(CAMINHO_BANCO, "utf-8");
  const banco = JSON.parse(conteudoArquivo) as Partial<BancoDeDados>;

  return {
    usuarios: banco.usuarios ?? [],
    despesas: banco.despesas ?? [],
  };
}

function salvarBanco(banco: BancoDeDados): void {
  writeFileSync(CAMINHO_BANCO, JSON.stringify(banco, null, 2), "utf-8");
}

/* ---------- Tabela: usuarios ---------- */

export function buscarUsuarioPorEmail(email: string): Usuario | undefined {
  const emailNormalizado: string = email.trim().toLowerCase();
  return lerBanco().usuarios.find((usuario) => usuario.email === emailNormalizado);
}

export function buscarUsuarioPorCpf(cpf: string): Usuario | undefined {
  return lerBanco().usuarios.find((usuario) => usuario.cpf === cpf);
}

export function buscarUsuarioPorId(idUsuario: string): Usuario | undefined {
  return lerBanco().usuarios.find((usuario) => usuario.id === idUsuario);
}

export function inserirUsuario(dadosUsuario: Omit<Usuario, "id" | "criadoEm">): Usuario {
  const banco: BancoDeDados = lerBanco();

  const novoUsuario: Usuario = {
    ...dadosUsuario,
    id: randomUUID(),
    criadoEm: new Date().toISOString(),
  };

  banco.usuarios.push(novoUsuario);
  salvarBanco(banco);

  return novoUsuario;
}

/* ---------- Tabela: despesas ---------- */

export function listarDespesasDoUsuario(idUsuario: string): Despesa[] {
  return lerBanco()
    .despesas.filter((despesa) => despesa.usuarioId === idUsuario)
    .sort((despesaA, despesaB) => despesaB.data.localeCompare(despesaA.data));
}

export function inserirDespesa(idUsuario: string, dadosDespesa: DadosDespesa): Despesa {
  const banco: BancoDeDados = lerBanco();

  const novaDespesa: Despesa = {
    id: randomUUID(),
    usuarioId: idUsuario,
    titulo: dadosDespesa.titulo.trim(),
    valor: dadosDespesa.valor,
    categoria: dadosDespesa.categoria,
    data: dadosDespesa.data,
  };

  banco.despesas.push(novaDespesa);
  salvarBanco(banco);

  return novaDespesa;
}

/* Retorna null quando a despesa não existe ou pertence a outro usuário. */
export function atualizarDespesa(
  idUsuario: string,
  idDespesa: string,
  dadosDespesa: DadosDespesa,
): Despesa | null {
  const banco: BancoDeDados = lerBanco();
  const despesaExistente: Despesa | undefined = banco.despesas.find(
    (despesa) => despesa.id === idDespesa && despesa.usuarioId === idUsuario,
  );

  if (!despesaExistente) {
    return null;
  }

  despesaExistente.titulo = dadosDespesa.titulo.trim();
  despesaExistente.valor = dadosDespesa.valor;
  despesaExistente.categoria = dadosDespesa.categoria;
  despesaExistente.data = dadosDespesa.data;
  salvarBanco(banco);

  return despesaExistente;
}

export function removerDespesa(idUsuario: string, idDespesa: string): boolean {
  const banco: BancoDeDados = lerBanco();
  const quantidadeAntes: number = banco.despesas.length;

  banco.despesas = banco.despesas.filter(
    (despesa) => !(despesa.id === idDespesa && despesa.usuarioId === idUsuario),
  );

  if (banco.despesas.length === quantidadeAntes) {
    return false;
  }

  salvarBanco(banco);
  return true;
}
