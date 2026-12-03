import type { Categoria } from "./types.ts";

export const CATEGORIAS: Categoria[] = [
  "Alimentos",
  "Transporte",
  "Lazer",
  "Saude",
  "Cartao",
  "Outros",
];

const NOMES_EXIBICAO_CATEGORIAS: Record<Categoria, string> = {
  Alimentos: "Alimentos",
  Transporte: "Transporte",
  Lazer: "Lazer",
  Saude: "Saúde",
  Cartao: "Cartão de Crédito",
  Outros: "Outros",
};

export function obterNomeCategoria(categoria: Categoria): string {
  return NOMES_EXIBICAO_CATEGORIAS[categoria];
}

export function ehCategoriaValida(valor: string): valor is Categoria {
  return (CATEGORIAS as string[]).includes(valor);
}

export function criarTotaisZerados(): Record<Categoria, number> {
  return {
    Alimentos: 0,
    Transporte: 0,
    Lazer: 0,
    Saude: 0,
    Cartao: 0,
    Outros: 0,
  };
}
