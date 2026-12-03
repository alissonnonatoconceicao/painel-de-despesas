import './style.css';
import type { Categoria, DadosDespesa, Despesa, FiltroRelatorio, Ordenacao, RelatorioDespesas, UsuarioPublico } from "./types.ts";
import { CATEGORIAS, criarTotaisZerados, obterNomeCategoria } from "./categorias.ts";
import { iniciarTema } from "./tema.ts";
import { validarDadosDespesa } from "./validacoes.ts";
import {
  CAMINHO_LOGIN,
  ErroApi,
  buscarUsuarioLogado,
  criarDespesa,
  editarDespesa,
  excluirDespesa,
  gerarRelatorio,
  listarDespesas,
  obterToken,
  removerToken,
} from "./api.ts";

let despesas: Despesa[] = [];
let idDespesaEmEdicao: string | null = null;
let ordenacaoAtual: Ordenacao = "dataDesc";

/* ---------- Elementos: sidebar ---------- */
const elementoNomeUsuario = document.querySelector<HTMLElement>("#nomeUsuarioLogado")!;
const botaoSair = document.querySelector<HTMLButtonElement>("#botaoSair")!;
const elementoSomaTotal = document.querySelector<HTMLElement>("#somaTotalDespesas")!;
const listaTotaisPorCategoria = document.querySelector<HTMLUListElement>("#totaisPorCategoria")!;
const botaoTema = document.querySelector<HTMLButtonElement>("#botaoTema")!;
/* ---------- Elementos: formulário (criar / atualizar) ---------- */
const formularioNovaDespesa = document.querySelector<HTMLFormElement>("#formNovaDespesa")!;
const tituloCardDespesa = document.querySelector<HTMLElement>("#tituloCardDespesa")!;
const campoTituloDespesa = document.querySelector<HTMLInputElement>("#tituloDespesa")!;
const campoValorDespesa = document.querySelector<HTMLInputElement>("#valorDespesa")!;
const campoDataDespesa = document.querySelector<HTMLInputElement>("#dataDespesa")!;
const campoCategoriaDespesa = document.querySelector<HTMLSelectElement>("#categoriaDespesa")!;
const botaoSalvarDespesa = document.querySelector<HTMLButtonElement>("#botaoAdicionarDespesa")!;
const botaoCancelarEdicao = document.querySelector<HTMLButtonElement>("#botaoCancelarEdicao")!;
const mensagemErroValidacao = document.querySelector<HTMLElement>("#mensagemErroValidacao")!;

/* ---------- Elementos: lista ---------- */
const listaDespesas = document.querySelector<HTMLUListElement>("#listaDespesas")!;
const mensagemListaVazia = document.querySelector<HTMLElement>("#mensagemListaVazia")!;
const campoOrdenacaoDespesas = document.querySelector<HTMLSelectElement>("#ordenacaoDespesas")!;
/* ---------- Elementos: relatório ---------- */
const formularioRelatorio = document.querySelector<HTMLFormElement>("#formRelatorio")!;
const campoCategoriaRelatorio = document.querySelector<HTMLSelectElement>("#categoriaRelatorio")!;
const campoDataInicioRelatorio = document.querySelector<HTMLInputElement>("#dataInicioRelatorio")!;
const campoDataFimRelatorio = document.querySelector<HTMLInputElement>("#dataFimRelatorio")!;
const botaoLimparRelatorio = document.querySelector<HTMLButtonElement>("#botaoLimparRelatorio")!;
const mensagemErroRelatorio = document.querySelector<HTMLElement>("#mensagemErroRelatorio")!;
const resultadoRelatorio = document.querySelector<HTMLElement>("#resultadoRelatorio")!;
const elementoQuantidadeRelatorio = document.querySelector<HTMLElement>("#quantidadeRelatorio")!;
const elementoTotalRelatorio = document.querySelector<HTMLElement>("#totalRelatorio")!;
const linhasRelatorio = document.querySelector<HTMLTableSectionElement>("#linhasRelatorio")!;
const mensagemRelatorioVazio = document.querySelector<HTMLElement>("#mensagemRelatorioVazio")!;

/* ---------- Funções puras ---------- */

function formatarValorMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/* "2026-11-16" -> "16/11/2026" (sem usar Date, para não sofrer com fuso horário) */
function formatarData(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function obterDataDeHoje(): string {
  const hoje = new Date();
  const mes: string = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia: string = String(hoje.getDate()).padStart(2, "0");
  return `${hoje.getFullYear()}-${mes}-${dia}`;
}

function somarValoresDaLista(lista: Despesa[]): number {
  return lista.reduce((soma, despesa) => soma + despesa.valor, 0);
}

function ordenarDespesas(lista: Despesa[], ordenacao: Ordenacao): Despesa[] {
  const copiaDaLista = [...lista];

  switch (ordenacao) {
    case "dataAsc":
    return copiaDaLista.sort((despesaA, despesaB) => despesaA.data.localeCompare(despesaB.data));
    case "valorAsc":
      return copiaDaLista.sort((despesaA, despesaB) => despesaA.valor - despesaB.valor);
    case "valorDesc":
      return copiaDaLista.sort((despesaA, despesaB) => despesaB.valor - despesaA.valor);
    default:
      return copiaDaLista.sort((despesaA, despesaB) => despesaB.data.localeCompare(despesaA.data));
  }
}

function calcularTotaisPorCategoria(lista: Despesa[]): Record<Categoria, number> {
  const totais: Record<Categoria, number> = criarTotaisZerados();

  for (const despesa of lista) {
    totais[despesa.categoria] = totais[despesa.categoria] + despesa.valor;
  }

  return totais;
}

/* ---------- Mensagens e erros ---------- */

function exibirMensagem(elemento: HTMLElement, mensagem: string | null): void {
  if (mensagem === null) {
    elemento.hidden = true;
    return;
  }

  elemento.textContent = mensagem;
  elemento.hidden = false;
}

function irParaLogin(): void {
  removerToken();
  window.location.replace(CAMINHO_LOGIN);
}

/* Sessão expirada (401) volta para o login; demais erros aparecem na tela. */
function tratarErro(erro: unknown, elementoMensagem: HTMLElement): void {
  if (erro instanceof ErroApi && erro.status === 401) {
    irParaLogin();
    return;
  }

  const mensagemErro: string = erro instanceof ErroApi ? erro.message : "Ocorreu um erro inesperado.";
  exibirMensagem(elementoMensagem, mensagemErro);
}

/* ---------- Formulário: criar / atualizar ---------- */

function lerFormularioDespesa(): DadosDespesa {
  return {
    titulo: campoTituloDespesa.value.trim(),
    valor: campoValorDespesa.value.trim() === "" ? Number.NaN : Number(campoValorDespesa.value),
    categoria: campoCategoriaDespesa.value as Categoria,
    data: campoDataDespesa.value,
  };
}

function limparFormulario(): void {
  campoTituloDespesa.value = "";
  campoValorDespesa.value = "";
  campoCategoriaDespesa.value = "";
  campoDataDespesa.value = obterDataDeHoje();
}

function iniciarEdicao(despesa: Despesa): void {
  idDespesaEmEdicao = despesa.id;

  campoTituloDespesa.value = despesa.titulo;
  campoValorDespesa.value = String(despesa.valor);
  campoCategoriaDespesa.value = despesa.categoria;
  campoDataDespesa.value = despesa.data;

  tituloCardDespesa.textContent = "Editar Despesa";
  botaoSalvarDespesa.textContent = "Salvar alterações";
  botaoCancelarEdicao.hidden = false;
  exibirMensagem(mensagemErroValidacao, null);

  atualizarListaDespesas();
  formularioNovaDespesa.scrollIntoView({ behavior: "smooth", block: "center" });
  campoTituloDespesa.focus({ preventScroll: true });
}

function encerrarEdicao(): void {
  idDespesaEmEdicao = null;

  tituloCardDespesa.textContent = "Nova Despesa";
  botaoSalvarDespesa.textContent = "Adicionar despesa";
  botaoCancelarEdicao.hidden = true;

  limparFormulario();
  exibirMensagem(mensagemErroValidacao, null);
  atualizarListaDespesas();
}

async function aoEnviarFormulario(evento: Event): Promise<void> {
  evento.preventDefault();

  const dadosDespesa: DadosDespesa = lerFormularioDespesa();
  const mensagemErro: string | null = validarDadosDespesa(dadosDespesa);

  if (mensagemErro !== null) {
    exibirMensagem(mensagemErroValidacao, mensagemErro);
    return;
  }

  botaoSalvarDespesa.disabled = true;

  try {
    if (idDespesaEmEdicao === null) {
      await criarDespesa(dadosDespesa);
    } else {
      await editarDespesa(idDespesaEmEdicao, dadosDespesa);
    }

    encerrarEdicao();
    await carregarDespesas();
  } catch (erro) {
    tratarErro(erro, mensagemErroValidacao);
  } finally {
    botaoSalvarDespesa.disabled = false;
  }
}

/* ---------- Lista: renderização, editar e excluir ---------- */

function criarItemDespesa(despesa: Despesa): HTMLLIElement {
  const item: HTMLLIElement = document.createElement("li");
  item.className = "despesa";
  item.dataset.idDespesa = despesa.id;

  if (despesa.id === idDespesaEmEdicao) {
    item.classList.add("despesa--editando");
  }

  const info: HTMLDivElement = document.createElement("div");
  info.className = "despesa__info";

  const titulo: HTMLParagraphElement = document.createElement("p");
  titulo.className = "despesa__titulo";
  titulo.textContent = despesa.titulo;

  const detalhes: HTMLDivElement = document.createElement("div");
  detalhes.className = "despesa__detalhes";

  const categoria: HTMLSpanElement = document.createElement("span");
  categoria.className = "despesa__categoria";
  categoria.textContent = obterNomeCategoria(despesa.categoria);

  const data: HTMLSpanElement = document.createElement("span");
  data.className = "despesa__data";
  data.textContent = formatarData(despesa.data);

  detalhes.append(categoria, data);
  info.append(titulo, detalhes);

  const acoes: HTMLDivElement = document.createElement("div");
  acoes.className = "despesa__acoes";

  const valor: HTMLParagraphElement = document.createElement("p");
  valor.className = "despesa__valor";
  valor.textContent = formatarValorMoeda(despesa.valor);

  const botaoEditar: HTMLButtonElement = document.createElement("button");
  botaoEditar.className = "despesa__botao-editar";
  botaoEditar.type = "button";
  botaoEditar.setAttribute("aria-label", `Editar despesa: ${despesa.titulo}`);
  botaoEditar.textContent = "Editar";

  const botaoExcluir: HTMLButtonElement = document.createElement("button");
  botaoExcluir.className = "despesa__botao-excluir";
  botaoExcluir.type = "button";
  botaoExcluir.setAttribute("aria-label", `Excluir despesa: ${despesa.titulo}`);
  botaoExcluir.textContent = "Excluir";

  acoes.append(valor, botaoEditar, botaoExcluir);
  item.append(info, acoes);

  return item;
}

function atualizarListaDespesas(): void {
  listaDespesas.textContent = "";

  if (despesas.length === 0) {
    mensagemListaVazia.hidden = false;
    return;
  }

  mensagemListaVazia.hidden = true;

  for (const despesa of ordenarDespesas(despesas, ordenacaoAtual)) {
    listaDespesas.append(criarItemDespesa(despesa));
  }
}

function atualizarResumo(): void {
  elementoSomaTotal.textContent = formatarValorMoeda(somarValoresDaLista(despesas));

  const totais: Record<Categoria, number> = calcularTotaisPorCategoria(despesas);
  listaTotaisPorCategoria.textContent = "";

  for (const categoria of CATEGORIAS) {
    const item: HTMLLIElement = document.createElement("li");
    item.className = "resumo__item";

    const nomeCategoria: HTMLSpanElement = document.createElement("span");
    nomeCategoria.className = "resumo__categoria";
    nomeCategoria.textContent = obterNomeCategoria(categoria);

    const valorCategoria: HTMLSpanElement = document.createElement("span");
    valorCategoria.className = "resumo__valor";
    valorCategoria.textContent = formatarValorMoeda(totais[categoria]);

    item.append(nomeCategoria, valorCategoria);
    listaTotaisPorCategoria.appendChild(item);
  }
}

function aoMudarOrdenacao(): void {
  ordenacaoAtual = campoOrdenacaoDespesas.value as Ordenacao;
  atualizarListaDespesas();
}

async function carregarDespesas(): Promise<void> {
  despesas = await listarDespesas();
  atualizarResumo();
  atualizarListaDespesas();

  // Mantém o relatório em dia se ele estiver aberto.
  if (!resultadoRelatorio.hidden) {
    await atualizarRelatorio();
  }
}

async function confirmarExclusao(idDespesa: string): Promise<void> {
  const despesaSelecionada: Despesa | undefined = despesas.find((despesa) => despesa.id === idDespesa);

  if (!despesaSelecionada) {
    return;
  }

  const confirmou: boolean = window.confirm(`Excluir a despesa "${despesaSelecionada.titulo}"?`);

  if (!confirmou) {
    return;
  }

  try {
    await excluirDespesa(idDespesa);

    if (idDespesaEmEdicao === idDespesa) {
      encerrarEdicao();
    }

    await carregarDespesas();
  } catch (erro) {
    tratarErro(erro, mensagemErroValidacao);
  }
}

function aoClicarNaLista(evento: Event): void {
  const elementoClicado = evento.target as HTMLElement;
  const itemDespesa = elementoClicado.closest<HTMLLIElement>(".despesa");
  const idDespesa: string | undefined = itemDespesa?.dataset.idDespesa;

  if (!idDespesa) {
    return;
  }

  if (elementoClicado.closest(".despesa__botao-excluir")) {
    void confirmarExclusao(idDespesa);
    return;
  }

  if (elementoClicado.closest(".despesa__botao-editar")) {
    const despesaSelecionada: Despesa | undefined = despesas.find((despesa) => despesa.id === idDespesa);

    if (despesaSelecionada) {
      iniciarEdicao(despesaSelecionada);
    }
  }
}

/* ---------- Relatório ---------- */

function lerFiltroRelatorio(): FiltroRelatorio {
  return {
    categoria: campoCategoriaRelatorio.value as Categoria | "",
    dataInicio: campoDataInicioRelatorio.value,
    dataFim: campoDataFimRelatorio.value,
  };
}

function exibirRelatorio(relatorio: RelatorioDespesas): void {
  elementoQuantidadeRelatorio.textContent = String(relatorio.quantidade);
  elementoTotalRelatorio.textContent = formatarValorMoeda(relatorio.total);
  linhasRelatorio.textContent = "";

  for (const despesa of relatorio.despesas) {
    const linha: HTMLTableRowElement = document.createElement("tr");

    const celulaData: HTMLTableCellElement = document.createElement("td");
    celulaData.textContent = formatarData(despesa.data);

    const celulaTitulo: HTMLTableCellElement = document.createElement("td");
    celulaTitulo.textContent = despesa.titulo;

    const celulaCategoria: HTMLTableCellElement = document.createElement("td");
    celulaCategoria.textContent = obterNomeCategoria(despesa.categoria);

    const celulaValor: HTMLTableCellElement = document.createElement("td");
    celulaValor.className = "relatorio__coluna-valor";
    celulaValor.textContent = formatarValorMoeda(despesa.valor);

    linha.append(celulaData, celulaTitulo, celulaCategoria, celulaValor);
    linhasRelatorio.append(linha);
  }

  mensagemRelatorioVazio.hidden = relatorio.quantidade > 0;
  resultadoRelatorio.hidden = false;
}

async function atualizarRelatorio(): Promise<void> {
  const filtro: FiltroRelatorio = lerFiltroRelatorio();

  if (filtro.dataInicio && filtro.dataFim && filtro.dataInicio > filtro.dataFim) {
    exibirMensagem(mensagemErroRelatorio, "A data inicial não pode ser maior que a data final.");
    return;
  }

  exibirMensagem(mensagemErroRelatorio, null);

  try {
    exibirRelatorio(await gerarRelatorio(filtro));
  } catch (erro) {
    tratarErro(erro, mensagemErroRelatorio);
  }
}

function aoEnviarRelatorio(evento: Event): void {
  evento.preventDefault();
  void atualizarRelatorio();
}

function limparRelatorio(): void {
  formularioRelatorio.reset();
  resultadoRelatorio.hidden = true;
  exibirMensagem(mensagemErroRelatorio, null);
}

/* ---------- Inicialização ---------- */

async function iniciarPainel(): Promise<void> {
  if (!obterToken()) {
    irParaLogin();
    return;
  }

  formularioNovaDespesa.addEventListener("submit", aoEnviarFormulario);
  botaoCancelarEdicao.addEventListener("click", encerrarEdicao);
  listaDespesas.addEventListener("click", aoClicarNaLista);
  formularioRelatorio.addEventListener("submit", aoEnviarRelatorio);
  botaoLimparRelatorio.addEventListener("click", limparRelatorio);
  botaoSair.addEventListener("click", irParaLogin);
campoOrdenacaoDespesas.addEventListener("change", aoMudarOrdenacao);  iniciarTema(botaoTema);
  limparFormulario();
  atualizarResumo();
  atualizarListaDespesas();

  try {
    const usuarioLogado: UsuarioPublico = await buscarUsuarioLogado();
    elementoNomeUsuario.textContent = usuarioLogado.nomeCompleto;
    await carregarDespesas();
  } catch (erro) {
    tratarErro(erro, mensagemErroValidacao);
  }
}

void iniciarPainel();
