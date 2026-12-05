import { Router } from "express";
import type { Request, Response } from "express";
import type { Categoria, DadosDespesa, Despesa, RelatorioDespesas, RespostaErro } from "../src/types.ts";
import { criarTotaisZerados, ehCategoriaValida } from "../src/categorias.ts";
import { validarDadosDespesa } from "../src/validacoes.ts";
import { atualizarDespesa, inserirDespesa, listarDespesasDoUsuario, removerDespesa } from "./banco.ts";
import { exigirAutenticacao } from "./autenticacao.ts";

export const rotasDespesas: Router = Router();

// Todas as rotas de despesas exigem login.
rotasDespesas.use(exigirAutenticacao);

function lerDadosDespesa(corpoRequisicao: unknown): DadosDespesa {
  const corpo = (corpoRequisicao ?? {}) as Record<string, unknown>;

  return {
    titulo: typeof corpo.titulo === "string" ? corpo.titulo : "",
    valor: typeof corpo.valor === "number" ? corpo.valor : Number.NaN,
    categoria: (typeof corpo.categoria === "string" ? corpo.categoria : "") as Categoria,
    data: typeof corpo.data === "string" ? corpo.data : "",
  };
}

function lerParametroTexto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

/* GET /api/despesas — lista as despesas do usuário logado */
rotasDespesas.get("/", async (_requisicao: Request, resposta: Response<Despesa[]>) => {
  resposta.json(await listarDespesasDoUsuario(resposta.locals.usuarioId));
});

/* GET /api/despesas/relatorio?categoria=&dataInicio=&dataFim= */
rotasDespesas.get("/relatorio", async (requisicao: Request, resposta: Response<RelatorioDespesas>) => {
  const categoriaFiltro: string = lerParametroTexto(requisicao.query.categoria);
  const dataInicio: string = lerParametroTexto(requisicao.query.dataInicio);
  const dataFim: string = lerParametroTexto(requisicao.query.dataFim);

  const despesasDoUsuario: Despesa[] = await listarDespesasDoUsuario(resposta.locals.usuarioId);

  const despesasFiltradas: Despesa[] = despesasDoUsuario.filter((despesa) => {
    if (ehCategoriaValida(categoriaFiltro) && despesa.categoria !== categoriaFiltro) {
      return false;
    }

    if (dataInicio && despesa.data < dataInicio) {
      return false;
    }

    if (dataFim && despesa.data > dataFim) {
      return false;
    }

    return true;
  });

  const totaisPorCategoria: Record<Categoria, number> = criarTotaisZerados();
  let totalGeral = 0;

  for (const despesa of despesasFiltradas) {
    totaisPorCategoria[despesa.categoria] += despesa.valor;
    totalGeral += despesa.valor;
  }

  resposta.json({
    despesas: despesasFiltradas,
    quantidade: despesasFiltradas.length,
    total: totalGeral,
    totaisPorCategoria,
  });
});

/* POST /api/despesas — cria uma despesa */
rotasDespesas.post("/", async (requisicao: Request, resposta: Response<Despesa | RespostaErro>) => {
  const dadosDespesa: DadosDespesa = lerDadosDespesa(requisicao.body);
  const mensagemErro: string | null = validarDadosDespesa(dadosDespesa);

  if (mensagemErro !== null) {
    resposta.status(400).json({ mensagem: mensagemErro });
    return;
  }

  resposta.status(201).json(await inserirDespesa(resposta.locals.usuarioId, dadosDespesa));
});

/* PUT /api/despesas/:id — atualiza uma despesa */
rotasDespesas.put("/:id", async (requisicao: Request<{ id: string }>, resposta: Response<Despesa | RespostaErro>) => {
  const dadosDespesa: DadosDespesa = lerDadosDespesa(requisicao.body);
  const mensagemErro: string | null = validarDadosDespesa(dadosDespesa);

  if (mensagemErro !== null) {
    resposta.status(400).json({ mensagem: mensagemErro });
    return;
  }

  const despesaAtualizada: Despesa | null = await atualizarDespesa(
    resposta.locals.usuarioId,
    requisicao.params.id,
    dadosDespesa,
  );

  if (!despesaAtualizada) {
    resposta.status(404).json({ mensagem: "Despesa não encontrada." });
    return;
  }

  resposta.json(despesaAtualizada);
});

/* DELETE /api/despesas/:id — exclui uma despesa */
rotasDespesas.delete("/:id", async (requisicao: Request<{ id: string }>, resposta: Response<RespostaErro>) => {
  const foiRemovida: boolean = await removerDespesa(resposta.locals.usuarioId, requisicao.params.id);

  if (!foiRemovida) {
    resposta.status(404).json({ mensagem: "Despesa não encontrada." });
    return;
  }

  resposta.status(204).end();
});