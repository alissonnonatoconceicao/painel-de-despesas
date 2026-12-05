import { Router } from "express";
import type { Request, Response } from "express";
import type { DadosCadastro, RespostaErro, RespostaLogin, Usuario, UsuarioPublico } from "../src/types.ts";
import { manterApenasDigitos, validarCadastro } from "../src/validacoes.ts";
import { buscarUsuarioPorCpf, buscarUsuarioPorEmail, buscarUsuarioPorId, inserirUsuario } from "./banco.ts";
import { conferirSenha, exigirAutenticacao, gerarHashSenha, gerarToken } from "./autenticacao.ts";

export const rotasAutenticacao: Router = Router();

function removerSenha(usuario: Usuario): UsuarioPublico {
  const { senhaHash: _senhaHash, ...usuarioPublico } = usuario;
  return usuarioPublico;
}

function lerTexto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

/* POST /api/auth/cadastro */
rotasAutenticacao.post(
  "/cadastro",
  async (requisicao: Request, resposta: Response<UsuarioPublico | RespostaErro>) => {
    const corpo = (requisicao.body ?? {}) as Record<string, unknown>;

    const dadosCadastro: DadosCadastro = {
      nomeCompleto: lerTexto(corpo.nomeCompleto).trim(),
      email: lerTexto(corpo.email).trim().toLowerCase(),
      telefone: manterApenasDigitos(lerTexto(corpo.telefone)),
      cpf: manterApenasDigitos(lerTexto(corpo.cpf)),
      senha: lerTexto(corpo.senha),
    };

    const mensagemErro: string | null = validarCadastro(dadosCadastro);

    if (mensagemErro !== null) {
      resposta.status(400).json({ mensagem: mensagemErro });
      return;
    }

    if (await buscarUsuarioPorEmail(dadosCadastro.email)) {
      resposta.status(409).json({ mensagem: "Já existe uma conta com este e-mail." });
      return;
    }

    if (await buscarUsuarioPorCpf(dadosCadastro.cpf)) {
      resposta.status(409).json({ mensagem: "Já existe uma conta com este CPF." });
      return;
    }

    const usuarioCriado: Usuario = await inserirUsuario({
      nomeCompleto: dadosCadastro.nomeCompleto,
      email: dadosCadastro.email,
      telefone: dadosCadastro.telefone,
      cpf: dadosCadastro.cpf,
      senhaHash: gerarHashSenha(dadosCadastro.senha),
    });

    resposta.status(201).json(removerSenha(usuarioCriado));
  },
);

/* POST /api/auth/login */
rotasAutenticacao.post("/login", async (requisicao: Request, resposta: Response<RespostaLogin | RespostaErro>) => {
  const corpo = (requisicao.body ?? {}) as Record<string, unknown>;
  const emailInformado: string = lerTexto(corpo.email);
  const senhaInformada: string = lerTexto(corpo.senha);

  const usuarioEncontrado: Usuario | undefined = await buscarUsuarioPorEmail(emailInformado);

  // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem).
  if (!usuarioEncontrado || !conferirSenha(senhaInformada, usuarioEncontrado.senhaHash)) {
    resposta.status(401).json({ mensagem: "E-mail ou senha inválidos." });
    return;
  }

  const token: string = gerarToken({ usuarioId: usuarioEncontrado.id, email: usuarioEncontrado.email });

  resposta.json({ token, usuario: removerSenha(usuarioEncontrado) });
});

/* GET /api/auth/eu — retorna o usuário dono do token */
rotasAutenticacao.get(
  "/eu",
  exigirAutenticacao,
  async (_requisicao: Request, resposta: Response<UsuarioPublico | RespostaErro>) => {
    const usuarioLogado: Usuario | undefined = await buscarUsuarioPorId(resposta.locals.usuarioId);

    if (!usuarioLogado) {
      resposta.status(401).json({ mensagem: "Usuário não encontrado. Faça login novamente." });
      return;
    }

    resposta.json(removerSenha(usuarioLogado));
  },
);