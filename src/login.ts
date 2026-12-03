import "./style.css";
import type { DadosCadastro, RespostaLogin } from "./types.ts";
import { CAMINHO_PAINEL, ErroApi, buscarUsuarioLogado, cadastrarUsuario, fazerLogin, obterToken, removerToken, salvarToken } from "./api.ts";
import { iniciarTema } from "./tema.ts";
import {
  formatarCpf,
  formatarTelefone,
  senhaTemCaractereEspecial,
  senhaTemTamanhoMinimo,
  validarCadastro,
  validarEmail,
} from "./validacoes.ts";

/* ---------- Elementos: login ---------- */
const cardLogin = document.querySelector<HTMLElement>("#cardLogin")!;
const formularioLogin = document.querySelector<HTMLFormElement>("#formLogin")!;
const campoEmailLogin = document.querySelector<HTMLInputElement>("#emailLogin")!;
const campoSenhaLogin = document.querySelector<HTMLInputElement>("#senhaLogin")!;
const botaoEntrar = document.querySelector<HTMLButtonElement>("#botaoEntrar")!;
const mensagemErroLogin = document.querySelector<HTMLElement>("#mensagemErroLogin")!;
const mensagemSucessoLogin = document.querySelector<HTMLElement>("#mensagemSucessoLogin")!;
const botaoIrParaCadastro = document.querySelector<HTMLButtonElement>("#botaoIrParaCadastro")!;
const botaoTema = document.querySelector<HTMLButtonElement>("#botaoTema")!;
/* ---------- Elementos: cadastro ---------- */
const cardCadastro = document.querySelector<HTMLElement>("#cardCadastro")!;
const formularioCadastro = document.querySelector<HTMLFormElement>("#formCadastro")!;
const campoNomeCadastro = document.querySelector<HTMLInputElement>("#nomeCadastro")!;
const campoEmailCadastro = document.querySelector<HTMLInputElement>("#emailCadastro")!;
const campoTelefoneCadastro = document.querySelector<HTMLInputElement>("#telefoneCadastro")!;
const campoCpfCadastro = document.querySelector<HTMLInputElement>("#cpfCadastro")!;
const campoSenhaCadastro = document.querySelector<HTMLInputElement>("#senhaCadastro")!;
const regraTamanhoSenha = document.querySelector<HTMLLIElement>("#regraTamanhoSenha")!;
const regraEspecialSenha = document.querySelector<HTMLLIElement>("#regraEspecialSenha")!;
const botaoCadastrar = document.querySelector<HTMLButtonElement>("#botaoCadastrar")!;
const mensagemErroCadastro = document.querySelector<HTMLElement>("#mensagemErroCadastro")!;
const botaoIrParaLogin = document.querySelector<HTMLButtonElement>("#botaoIrParaLogin")!;

/* ---------- Utilitários de interface ---------- */

function exibirMensagem(elemento: HTMLElement, mensagem: string | null): void {
  if (mensagem === null) {
    elemento.hidden = true;
    return;
  }

  elemento.textContent = mensagem;
  elemento.hidden = false;
}

function definirCarregando(botao: HTMLButtonElement, carregando: boolean, textoPadrao: string): void {
  botao.disabled = carregando;
  botao.textContent = carregando ? "Aguarde..." : textoPadrao;
}

function obterMensagemDeErro(erro: unknown): string {
  return erro instanceof ErroApi ? erro.message : "Ocorreu um erro inesperado. Tente novamente.";
}

function mostrarTelaLogin(): void {
  cardCadastro.hidden = true;
  cardLogin.hidden = false;
  exibirMensagem(mensagemErroCadastro, null);
  campoEmailLogin.focus();
}

function mostrarTelaCadastro(): void {
  cardLogin.hidden = true;
  cardCadastro.hidden = false;
  exibirMensagem(mensagemErroLogin, null);
  exibirMensagem(mensagemSucessoLogin, null);
  campoNomeCadastro.focus();
}

/* ---------- Login ---------- */

async function aoEnviarLogin(evento: Event): Promise<void> {
  evento.preventDefault();
  exibirMensagem(mensagemSucessoLogin, null);

  const emailInformado: string = campoEmailLogin.value.trim();
  const senhaInformada: string = campoSenhaLogin.value;

  if (!validarEmail(emailInformado)) {
    exibirMensagem(mensagemErroLogin, "Informe um e-mail válido.");
    return;
  }

  if (senhaInformada.length === 0) {
    exibirMensagem(mensagemErroLogin, "Informe sua senha.");
    return;
  }

  definirCarregando(botaoEntrar, true, "Entrar");

  try {
    const respostaLogin: RespostaLogin = await fazerLogin({ email: emailInformado, senha: senhaInformada });
    salvarToken(respostaLogin.token);
    window.location.replace(CAMINHO_PAINEL);
  } catch (erro) {
    exibirMensagem(mensagemErroLogin, obterMensagemDeErro(erro));
    definirCarregando(botaoEntrar, false, "Entrar");
  }
}

/* ---------- Cadastro ---------- */

function atualizarRegrasSenha(): void {
  const senhaDigitada: string = campoSenhaCadastro.value;
  regraTamanhoSenha.classList.toggle("regras-senha__item--ok", senhaTemTamanhoMinimo(senhaDigitada));
  regraEspecialSenha.classList.toggle("regras-senha__item--ok", senhaTemCaractereEspecial(senhaDigitada));
}

function aplicarMascaraTelefone(): void {
  campoTelefoneCadastro.value = formatarTelefone(campoTelefoneCadastro.value);
}

function aplicarMascaraCpf(): void {
  campoCpfCadastro.value = formatarCpf(campoCpfCadastro.value);
}

async function aoEnviarCadastro(evento: Event): Promise<void> {
  evento.preventDefault();

  const dadosCadastro: DadosCadastro = {
    nomeCompleto: campoNomeCadastro.value.trim(),
    email: campoEmailCadastro.value.trim(),
    telefone: campoTelefoneCadastro.value,
    cpf: campoCpfCadastro.value,
    senha: campoSenhaCadastro.value,
  };

  const mensagemErro: string | null = validarCadastro(dadosCadastro);

  if (mensagemErro !== null) {
    exibirMensagem(mensagemErroCadastro, mensagemErro);
    return;
  }

  definirCarregando(botaoCadastrar, true, "Criar conta");

  try {
    await cadastrarUsuario(dadosCadastro);

    formularioCadastro.reset();
    atualizarRegrasSenha();
    mostrarTelaLogin();

    campoEmailLogin.value = dadosCadastro.email;
    campoSenhaLogin.focus();
    exibirMensagem(mensagemSucessoLogin, "Conta criada com sucesso! Agora é só entrar com sua senha.");
  } catch (erro) {
    exibirMensagem(mensagemErroCadastro, obterMensagemDeErro(erro));
  } finally {
    definirCarregando(botaoCadastrar, false, "Criar conta");
  }
}

/* ---------- Inicialização ---------- */

async function redirecionarSeJaLogado(): Promise<void> {
  if (!obterToken()) {
    return;
  }

  try {
    await buscarUsuarioLogado();
    window.location.replace(CAMINHO_PAINEL);
  } catch {
    removerToken();
  }
}

function iniciarTelaLogin(): void {
  iniciarTema(botaoTema);
  formularioLogin.addEventListener("submit", aoEnviarLogin);
  formularioCadastro.addEventListener("submit", aoEnviarCadastro);
  botaoIrParaCadastro.addEventListener("click", mostrarTelaCadastro);
  botaoIrParaLogin.addEventListener("click", mostrarTelaLogin);
  campoSenhaCadastro.addEventListener("input", atualizarRegrasSenha);
  campoTelefoneCadastro.addEventListener("input", aplicarMascaraTelefone);
  campoCpfCadastro.addEventListener("input", aplicarMascaraCpf);

  void redirecionarSeJaLogado();
}

iniciarTelaLogin();
