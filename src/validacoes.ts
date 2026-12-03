/*
 * Validações compartilhadas entre o front-end (Vite) e o servidor (Express).
 * Assim as mesmas regras valem nos dois lados.
 */
import type { DadosCadastro, DadosDespesa } from "./types.ts";
import { ehCategoriaValida } from "./categorias.ts";

export const TAMANHO_MINIMO_SENHA = 6;

const REGEX_CARACTERE_ESPECIAL = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function manterApenasDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

export function senhaTemTamanhoMinimo(senha: string): boolean {
  return senha.length >= TAMANHO_MINIMO_SENHA;
}

export function senhaTemCaractereEspecial(senha: string): boolean {
  return REGEX_CARACTERE_ESPECIAL.test(senha);
}

export function validarSenha(senha: string): string | null {
  if (!senhaTemTamanhoMinimo(senha)) {
    return `A senha deve ter no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`;
  }

  if (!senhaTemCaractereEspecial(senha)) {
    return "A senha deve conter pelo menos um caractere especial (ex.: ! @ # $ %).";
  }

  return null;
}

export function validarEmail(email: string): boolean {
  return REGEX_EMAIL.test(email.trim());
}

export function validarTelefone(telefone: string): boolean {
  const digitosTelefone: string = manterApenasDigitos(telefone);
  return digitosTelefone.length === 10 || digitosTelefone.length === 11;
}

/* Validação oficial do CPF pelos dígitos verificadores. */
export function validarCpf(cpf: string): boolean {
  const digitosCpf: string = manterApenasDigitos(cpf);

  if (digitosCpf.length !== 11 || /^(\d)\1{10}$/.test(digitosCpf)) {
    return false;
  }

  const calcularDigitoVerificador = (quantidadeDigitos: number): number => {
    let somaPonderada = 0;

    for (let posicao = 0; posicao < quantidadeDigitos; posicao++) {
      somaPonderada += Number(digitosCpf[posicao]) * (quantidadeDigitos + 1 - posicao);
    }

    const restoDivisao: number = (somaPonderada * 10) % 11;
    return restoDivisao === 10 ? 0 : restoDivisao;
  };

  const primeiroDigito: number = calcularDigitoVerificador(9);
  const segundoDigito: number = calcularDigitoVerificador(10);

  return primeiroDigito === Number(digitosCpf[9]) && segundoDigito === Number(digitosCpf[10]);
}

export function validarCadastro(dados: DadosCadastro): string | null {
  if (dados.nomeCompleto.trim().split(/\s+/).length < 2) {
    return "Informe seu nome completo (nome e sobrenome).";
  }

  if (!validarEmail(dados.email)) {
    return "Informe um e-mail válido.";
  }

  if (!validarTelefone(dados.telefone)) {
    return "Informe um telefone válido com DDD.";
  }

  if (!validarCpf(dados.cpf)) {
    return "Informe um CPF válido.";
  }

  return validarSenha(dados.senha);
}

export function validarDadosDespesa(dados: DadosDespesa): string | null {
  if (typeof dados.titulo !== "string" || dados.titulo.trim().length === 0) {
    return "Informe o título da despesa.";
  }

  if (typeof dados.valor !== "number" || Number.isNaN(dados.valor) || dados.valor <= 0) {
    return "Informe um valor válido para a despesa.";
  }

  if (typeof dados.categoria !== "string" || !ehCategoriaValida(dados.categoria)) {
    return "Selecione uma categoria para a despesa.";
  }

  if (typeof dados.data !== "string" || !REGEX_DATA.test(dados.data)) {
    return "Informe a data da despesa.";
  }

  return null;
}

/* Máscaras de exibição */

export function formatarCpf(cpf: string): string {
  return manterApenasDigitos(cpf)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function formatarTelefone(telefone: string): string {
  const digitosTelefone: string = manterApenasDigitos(telefone).slice(0, 11);

  if (digitosTelefone.length <= 10) {
    return digitosTelefone
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }

  return digitosTelefone
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}
