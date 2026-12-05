/*
 * Banco de dados MySQL.
 * Mesmas funções do banco JSON, mas agora com "async": o MySQL responde
 * depois, então cada função devolve uma Promise e quem chama usa "await".
 */
import { randomUUID } from "node:crypto";
import { createPool } from "mysql2/promise";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { Categoria, DadosDespesa, Despesa, Usuario } from "../src/types.ts";

// Conexão (pool) criada uma vez. Os dados vêm do arquivo .env.
const conexaoMysql = createPool({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORTA ?? 3306),
  user: process.env.DB_USUARIO ?? "root",
  password: process.env.DB_SENHA ?? "",
  database: process.env.DB_NOME ?? "painel_despesas",
  dateStrings: true, // devolve DATE como texto "AAAA-MM-DD" (e não como objeto Date)
  connectionLimit: 5,
});

/* ---------- Formato das linhas que o MySQL devolve ---------- */

type LinhaUsuario = RowDataPacket & {
  id: string;
  nome_completo: string;
  email: string;
  telefone: string;
  cpf: string;
  senha_hash: string;
  criado_em: string;
};

type LinhaDespesa = RowDataPacket & {
  id: string;
  usuario_id: string;
  titulo: string;
  valor: string | number; // DECIMAL chega como texto
  categoria: Categoria;
  data_despesa: string;
};

/* Converte "linha do banco" (nome_completo) em "objeto do projeto" (nomeCompleto). */

function converterUsuario(linha: LinhaUsuario): Usuario {
  return {
    id: linha.id,
    nomeCompleto: linha.nome_completo,
    email: linha.email,
    telefone: linha.telefone,
    cpf: linha.cpf,
    senhaHash: linha.senha_hash,
    criadoEm: linha.criado_em,
  };
}

function converterDespesa(linha: LinhaDespesa): Despesa {
  return {
    id: linha.id,
    usuarioId: linha.usuario_id,
    titulo: linha.titulo,
    valor: Number(linha.valor),
    categoria: linha.categoria,
    data: linha.data_despesa,
  };
}

/* ---------- Tabela: usuarios ---------- */

export async function buscarUsuarioPorEmail(email: string): Promise<Usuario | undefined> {
  const emailNormalizado: string = email.trim().toLowerCase();
  const [linhas] = await conexaoMysql.execute<LinhaUsuario[]>(
    "SELECT * FROM usuarios WHERE email = ? LIMIT 1",
    [emailNormalizado],
  );
  return linhas[0] ? converterUsuario(linhas[0]) : undefined;
}

export async function buscarUsuarioPorCpf(cpf: string): Promise<Usuario | undefined> {
  const [linhas] = await conexaoMysql.execute<LinhaUsuario[]>(
    "SELECT * FROM usuarios WHERE cpf = ? LIMIT 1",
    [cpf],
  );
  return linhas[0] ? converterUsuario(linhas[0]) : undefined;
}

export async function buscarUsuarioPorId(idUsuario: string): Promise<Usuario | undefined> {
  const [linhas] = await conexaoMysql.execute<LinhaUsuario[]>(
    "SELECT * FROM usuarios WHERE id = ? LIMIT 1",
    [idUsuario],
  );
  return linhas[0] ? converterUsuario(linhas[0]) : undefined;
}

export async function inserirUsuario(
  dadosUsuario: Omit<Usuario, "id" | "criadoEm">,
): Promise<Usuario> {
  const idNovoUsuario: string = randomUUID();

  await conexaoMysql.execute<ResultSetHeader>(
    `INSERT INTO usuarios (id, nome_completo, email, telefone, cpf, senha_hash)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      idNovoUsuario,
      dadosUsuario.nomeCompleto,
      dadosUsuario.email,
      dadosUsuario.telefone,
      dadosUsuario.cpf,
      dadosUsuario.senhaHash,
    ],
  );

  const usuarioCriado: Usuario | undefined = await buscarUsuarioPorId(idNovoUsuario);

  if (!usuarioCriado) {
    throw new Error("Usuário não encontrado logo após o cadastro.");
  }

  return usuarioCriado;
}

/* ---------- Tabela: despesas ---------- */

export async function listarDespesasDoUsuario(idUsuario: string): Promise<Despesa[]> {
  const [linhas] = await conexaoMysql.execute<LinhaDespesa[]>(
    "SELECT * FROM despesas WHERE usuario_id = ? ORDER BY data_despesa DESC",
    [idUsuario],
  );
  return linhas.map(converterDespesa);
}

export async function inserirDespesa(
  idUsuario: string,
  dadosDespesa: DadosDespesa,
): Promise<Despesa> {
  const novaDespesa: Despesa = {
    id: randomUUID(),
    usuarioId: idUsuario,
    titulo: dadosDespesa.titulo.trim(),
    valor: dadosDespesa.valor,
    categoria: dadosDespesa.categoria,
    data: dadosDespesa.data,
  };

  await conexaoMysql.execute<ResultSetHeader>(
    `INSERT INTO despesas (id, usuario_id, titulo, valor, categoria, data_despesa)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      novaDespesa.id,
      novaDespesa.usuarioId,
      novaDespesa.titulo,
      novaDespesa.valor,
      novaDespesa.categoria,
      novaDespesa.data,
    ],
  );

  return novaDespesa;
}

/* Retorna null quando a despesa não existe ou pertence a outro usuário. */
export async function atualizarDespesa(
  idUsuario: string,
  idDespesa: string,
  dadosDespesa: DadosDespesa,
): Promise<Despesa | null> {
  const [linhasExistentes] = await conexaoMysql.execute<LinhaDespesa[]>(
    "SELECT * FROM despesas WHERE id = ? AND usuario_id = ?",
    [idDespesa, idUsuario],
  );

  if (!linhasExistentes[0]) {
    return null;
  }

  const despesaAtualizada: Despesa = {
    id: idDespesa,
    usuarioId: idUsuario,
    titulo: dadosDespesa.titulo.trim(),
    valor: dadosDespesa.valor,
    categoria: dadosDespesa.categoria,
    data: dadosDespesa.data,
  };

  await conexaoMysql.execute<ResultSetHeader>(
    `UPDATE despesas SET titulo = ?, valor = ?, categoria = ?, data_despesa = ?
     WHERE id = ? AND usuario_id = ?`,
    [
      despesaAtualizada.titulo,
      despesaAtualizada.valor,
      despesaAtualizada.categoria,
      despesaAtualizada.data,
      idDespesa,
      idUsuario,
    ],
  );

  return despesaAtualizada;
}

export async function removerDespesa(idUsuario: string, idDespesa: string): Promise<boolean> {
  const [resultado] = await conexaoMysql.execute<ResultSetHeader>(
    "DELETE FROM despesas WHERE id = ? AND usuario_id = ?",
    [idDespesa, idUsuario],
  );
  return resultado.affectedRows > 0;
}