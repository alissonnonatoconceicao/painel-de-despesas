import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import type { ConteudoToken, RespostaErro } from "../src/types.ts";

const TEMPO_EXPIRACAO_TOKEN = "2h";
const SEGREDO_PADRAO_DESENVOLVIMENTO = "segredo-apenas-para-desenvolvimento";

function obterSegredoJwt(): string {
  return process.env.JWT_SEGREDO ?? SEGREDO_PADRAO_DESENVOLVIMENTO;
}

/* ---------- Senha (hash com scrypt + salt aleatório) ---------- */

export function gerarHashSenha(senha: string): string {
  const salt: string = randomBytes(16).toString("hex");
  const hash: string = scryptSync(senha, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function conferirSenha(senha: string, senhaHashSalva: string): boolean {
  const [salt, hashSalvo] = senhaHashSalva.split(":");

  if (!salt || !hashSalvo) {
    return false;
  }

  const hashInformado: Buffer = scryptSync(senha, salt, 64);
  const bufferHashSalvo: Buffer = Buffer.from(hashSalvo, "hex");

  return bufferHashSalvo.length === hashInformado.length && timingSafeEqual(bufferHashSalvo, hashInformado);
}

/* ---------- JWT ---------- */

export function gerarToken(conteudo: ConteudoToken): string {
  return jwt.sign(conteudo, obterSegredoJwt(), { expiresIn: TEMPO_EXPIRACAO_TOKEN });
}

function lerToken(token: string): ConteudoToken | null {
  try {
    const conteudoDecodificado = jwt.verify(token, obterSegredoJwt());

    if (typeof conteudoDecodificado === "string" || typeof conteudoDecodificado.usuarioId !== "string") {
      return null;
    }

    return { usuarioId: conteudoDecodificado.usuarioId, email: String(conteudoDecodificado.email) };
  } catch {
    return null;
  }
}

/*
 * Middleware: exige o cabeçalho "Authorization: Bearer <token>".
 * Quando válido, disponibiliza o id do usuário em res.locals.usuarioId.
 */
export function exigirAutenticacao(requisicao: Request, resposta: Response<RespostaErro>, proximo: NextFunction): void {
  const cabecalhoAutorizacao: string = requisicao.headers.authorization ?? "";
  const [tipoToken, token] = cabecalhoAutorizacao.split(" ");

  if (tipoToken !== "Bearer" || !token) {
    resposta.status(401).json({ mensagem: "Faça login para continuar." });
    return;
  }

  const conteudoToken: ConteudoToken | null = lerToken(token);

  if (!conteudoToken) {
    resposta.status(401).json({ mensagem: "Sessão expirada. Faça login novamente." });
    return;
  }

  resposta.locals.usuarioId = conteudoToken.usuarioId;
  proximo();
}

export function avisarSeSegredoPadrao(): void {
  if (!process.env.JWT_SEGREDO) {
    console.warn("[aviso] JWT_SEGREDO não definido no .env — usando segredo padrão de desenvolvimento.");
  }
}
