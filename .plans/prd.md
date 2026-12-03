# PRD — Painel de Despesas

> **Status:** Draft para implementação
> **Fonte:** `./.plans/brain-dump.md`
> **Stack base:** Vite + Vanilla TypeScript (HTML + CSS + TS)

---

## 1. Sumário

1. [Introdução](#1-introdução)
2. [Requisitos Funcionais](#2-requisitos-funcionais)
3. [Requisitos Técnicos](#3-requisitos-técnicos)
4. [Requisitos Não Funcionais](#4-requisitos-não-funcionais)
5. [Requisitos Visuais e de Experiência (UX/UI)](#5-requisitos-visuais-e-de-experiência-uxui)
6. [Modelo de Dados](#6-modelo-de-dados)
7. [Critérios de Aceite](#7-critérios-de-aceite)
8. [Fora do Escopo (Backlog)](#8-fora-do-escopo-backlog)
9. [Roadmap Sugerido](#9-roadmap-sugerido)

---

## 1. Introdução

### 1.1 Problema

O usuário precisa registrar despesas pessoais em um painel simples, sem depender de planilhas ou aplicativos complexos, para ter **visibilidade imediata** do quanto já gastou e quanto falta gastar.

### 1.2 Solução

Painel web (SPA de página única) que permite:

- Adicionar uma nova despesa (título, valor e categoria).
- Listar todas as despesas cadastradas.
- Acompanhar, em tempo real, a soma total gasta e o total por categoria.

### 1.3 Objetivo Principal

Entregar uma base funcional e visualmente limpa que permita ao usuário registrar despesas e visualizar o resumo consolidado, com código simples e fácil manutenção para evolução futura.

### 1.4 Escopo

**Dentro do escopo:**

- Painel com card de nova despesa.
- Lista de despesas.
- Sidebar com soma total e totais por categoria.

**Fora do escopo (por enquanto):**

- Persistência em banco/API (local ou remota).
- Autenticação de usuários.
- Exclusão de despesas (pode ser backlog).
- Edição de despesas existentes (pode ser backlog).

---

## 2. Requisitos Funcionais

### RF-01 — Cadastro de Nova Despesa

**Prioridade:** Alta

O sistema **DEVE** permitir a criação de uma nova despesa através de um formulário (card) contendo:

| Campo | Tipo | Obrigatório |
|---|---|---|
| `titulo` | `string` | Sim |
| `valor` | `number` | Sim |
| `categoria` | `Categoria` | Sim |

**Regras de negócio:**

- O valor **DEVE** ser tratado como número (não como string) e convertido via `parseFloat` com sanitização.
- O valor deve ser **maior que zero** para ser aceito.
- O título deve ter conteúdo (trim) para ser aceito.
- O `id` é gerado pelo próprio sistema (identificador único em formato de string).

**Critérios de aceite:**

- Ao submeter o formulário válido, a despesa é adicionada ao estado e aparece na lista.
- Ao submeter com dados inválidos, exibe-se erro de validação e a despesa **NÃO** é criada.

---

### RF-02 — Listagem de Despesas

**Prioridade:** Alta

O sistema **DEVE** exibir todas as despesas cadastradas em uma lista abaixo do card de adicionar.

**Regras de negócio:**

- Cada item da lista **DEVE** exibir: título, valor formatado como moeda (R$), categoria e botão de excluir.
- A lista deve refletir o estado atual do array de despesas (renderização dinâmica).

**Critérios de aceite:**

- Toda despesa adicionada aparece na lista.
- Ao adicionar uma nova despesa, a lista e os totais são recalculados automaticamente.

---

### RF-03 — Resumo Financeiro (Sidebar)

**Prioridade:** Alta

A sidebar **DEVE** exibir:

1. **Soma Total** de todas as despesas cadastradas.
2. **Total por categoria**, com o agrupamento das 5 categorias fixas.

**Regras de negócio:**

- A soma total é a soma aritmética de todos os valores das despesas.
- O total por categoria é a soma dos valores filtrados pela categoria.

**Critérios de aceite:**

- A soma total e os totais por categoria **DEVEM** ser atualizados em tempo real ao adicionar/remover despesas.
- Quando não houver despesas, os valores exibidos devem ser `0`.

---

### RF-04 — Categorias

**Prioridade:** Média

As categorias são **fixas** e definidas no domínio:

```
"Alimentos" | "Transporte" | "Lazer" | "Saúde" | "Outros"
```

**Regras de negócio:**

- O formulário **DEVE** oferecer apenas essas 5 categorias como opções.
- A categoria **DEVE** ser obrigatória no cadastro.

---

### RF-05 — Ausência de Persistência

**Prioridade:** Alta

**Não** deve existir persistência de dados (localStorage, sessionStorage, backend, etc.).

- O estado vive apenas em memória, no ciclo de vida da aplicação.
- Ao recarregar a página, o painel inicia **vazio**.

---

### RF-06 — Exclusão de Despesa

**Prioridade:** Alta

O sistema **DEVE** permitir a exclusão de uma despesa já cadastrada.

**Regras de negócio:**

- Cada item da lista **DEVE** exibir um botão de excluir.
- Ao excluir, a despesa é removida do estado e os totais são recalculados.

**Critérios de aceite:**

- Ao clicar no botão excluir de um item, a despesa desaparece da lista e os totais são atualizados.

---

## 3. Requisitos Técnicos

### 3.1 Stack e Ferramentas

| Item | Requisito |
|---|---|
| Build tool | Vite |
| Linguagem | TypeScript (strict mode) |
| Sintaxe | HTML + CSS puro (sem framework CSS) |
| Linguagem de programação | JavaScript/TypeScript Vanilla (sem frameworks de UI) |

### 3.2 Arquitetura

Arquitetura em **página única**, dividida em duas responsabilidades:

- **HTML:** estrutura definida **diretamente no `index.html`** (shell estático com containers prontos para receber dados).
- **TypeScript:** responsável **apenas pela manipulação dos dados** (estado, regras de negócio, validação) e pela **atualização pontual do DOM** já existente.

**Fluxo de implementação:**

1. O `index.html` define a estrutura fixa: formulário de nova despesa, lista de despesas e sidebar de resumo.
2. O TypeScript mantém o estado (array de despesas) e as funções de domínio (adição, cálculo de totais, formatação, validação).
3. Eventos registrados no TypeScript leem os dados do formulário/HTML e atualizam o DOM.

**Separação de responsabilidades:**

- **Tipos** (`src/types.ts`);
- **Lógica de domínio** (adição, cálculo de totais, formatação, validação);
- **Manipulação do DOM** (consultar elementos, atualizar valores/containers);
- **Bootstrap** (`src/main.ts`).

### 3.3 Tipos (`src/types.ts`)

**Todos os tipos do projeto DEVEM estar centralizados no arquivo `src/types.ts`.**

```ts
export type Categoria =
  | "Alimentos"
  | "Transporte"
  | "Lazer"
  | "Saúde"
  | "Outros";

export type Despesa = {
  id: string;
  titulo: string;
  valor: number;
  categoria: Categoria;
};
```

### 3.4 Manipulação de Eventos

- **NÃO** deve haver handlers inline no HTML (`onclick`, `oninput`, etc.).
- Todo evento **DEVE** ser registrado via `addEventListener` no TypeScript.
- O TypeScript **NÃO** monta o HTML**: ele apenas consulta os elementos já existentes no DOM (via `querySelector` ou refs) e atualiza seus conteúdos.

### 3.5 Estado e Lógica

- O array de despesas **DEVE** ser reutilizado/atualizado a cada operação.
- Cálculos de soma e totais **DEVEM** ser funções puras e reutilizáveis.
- Validações de entrada **DEVEM** ocorrer antes de mutar o estado.
- **Nenhuma função deve montar o HTML**: o DOM é atualizado pontualmente com os dados calculados.

### 3.6 Persistência

- **Proibido** uso de `localStorage`, `sessionStorage`, cookies, backend ou qualquer camada de persistência.
- Estado em memória apenas.

### 3.7 Build e Qualidade

- O build **DEVE** passar com `npm run build` (executa `tsc && vite build`).
- O TypeScript **DEVE** estar em modo estrito e respeitar as configurações atuais do `tsconfig.json`
  (sem `any`, sem `let` desnecessário, etc.).

### 3.8 Convenções de Código

- **Nomes de variáveis** em português, curtos porém **bem explícitos** (proibido uso de nomes isolados como `c`, `x`, `y`, `t`, etc.).
- Nomes descritivos: `valorTotalDespesas`, `tituloDespesa`, `listaDespesas`, `categoriaSelecionada`, etc.
- Código simples e de fácil manutenção — evitar abstrações desnecessárias.
- **Tipos definidos via `type` (type aliases)** — **não** usar `interface`.
- Sem frameworks além do essencial.

---

## 4. Requisitos Não Funcionais

### 4.1 Performance

- A aplicação **DEVE** ser leve (sem dependências de runtime além do Vite).
- O recálculo de totais **DEVE** ser trivial em escala (dezenas de itens).

### 4.2 Compatibilidade

- Navegadores modernos (Chrome, Firefox, Edge, Safari recentes).
- Layout responsivo (desktop e mobile).

### 4.3 Segurança

- Nenhum dado sensível é tratado (sem autenticação/colet de dados).
- Validação de entrada do lado do cliente para evitar injeção de conteúdo indevido no render.

---

## 5. Requisitos Visuais e de Experiência (UX/UI)

### 5.1 Layout Geral

```
+--------------------------------------------------------------+
|  [ SIDEBAR (esquerda) ]          |  [ CARD DE NOVA DESPESA ]  |
|  - Soma total                   |                            |
|  - Totais por categoria         |                            |
|                                   |                            |
|                                   |                            |
|  [ LISTA DE DESPESAS ]           |                            |
+--------------------------------------------------------------+
```

- **Sidebar fixa** à esquerda com resumo.
- **Área principal** com card de adicionar no topo e lista abaixo.

### 5.2 Sidebar

**Requisitos visuais:**

- Exibir label "Soma Total" com o valor formatado (R$).
- Exibir uma linha de total por categoria, com o nome da categoria e seu valor.
- Destaque visual para a categoria com maior gasto (desejável; opcional no MVP).

### 5.3 Card de Nova Despesa

**Requisitos visuais:**

- Container com borda, cantos arredondados e sombra sutil (estilo "card").
- Campos: título (texto), valor (número), categoria (select com as 5 opções).
- Botão de adicionar com texto claro, ex.: "Adicionar despesa".
- Estados visuais: campo inválido destacado / mensagem de erro; botão desabilitado quando o formulário está inválido.

### 5.4 Lista de Despesas

**Requisitos visuais:**

- Cada despesa como um item/card listável.
- Exibir título, valor formatado como moeda (R$) e categoria.
- Indicação visual claro de que cada item sejam removíveis ou editáveis no futuro (MVP: apenas exibição).

### 5.5 Estados da Interface

- **Estado vazio:** mensagem amigável quando não houver despesas cadastradas (ex.: "Nenhuma despesa cadastrada ainda").
- **Estado com dados:** lista preenchida + totais atualizados.

### 5.6 Responsividade

- Em telas menores, o layout deve empilhar (sidebar abaixo da lista / área principal).

### 5.7 Acessibilidade e Usabilidade

- Labels associados aos campos.
- Contraste adequado entre texto e fundo.
- Foco visível nos elementos interativos.
- Botões com área de toque adequada.

### 5.8 Paleta de Cores e Fundo

**Requisitos visuais:**

- **Fundo:** preto acinzentado (ex.: `#121212` ou `#1A1A1A`) — **não** preto puro (`#000000`), para evitar sensação de contraste excessivo.
- **Cores de destaque (layout):** tons de **roxo** (ex.: `#aa3bff`, violeta), aplicados em elementos como botões, títulos, destaques e foco.
- **Texto:** claro (neutro, quase branco) sobre o fundo escuro.
- **Bordas/divisórias:** sutis, com contraste adequado no tema escuro.

---

## 6. Modelo de Dados

### 6.1 Tipos

```ts
export type Categoria =
  | "Alimentos"
  | "Transporte"
  | "Lazer"
  | "Saúde"
  | "Outros";

export type Despesa = {
  id: string;
  titulo: string;
  valor: number;
  categoria: Categoria;
};
```

### 6.2 Somas derivadas (não persistidas)

- `somaTotalDespesas: number` — soma de `despesas[].valor`.
- `somasPorCategoria: Record<Categoria, number>` — agregação por categoria.

---

## 7. Critérios de Aceite

| ID | Critério |
|---|---|
| AC-01 | Ao preencher título, valor e categoria e adicionar, a despesa aparece na lista e os totais são recalculados. |
| AC-02 | Valores são tratados como número e exibidos formatados em R$. |
| AC-03 | A soma total é a soma de todos os valores cadastrados. |
| AC-04 | Cada categoria exibe o total gasto com as 5 categorias fixas. |
| AC-05 | Não há persistência: ao recarregar a página, o estado é zerado. |
| AC-06 | Nenhum evento é registrado inline no HTML. |
| AC-07 | Todos os tipos estão em `src/types.ts` e são declarados com `type` (type aliases). |
| AC-08 | `npm run build` concluí sem erros de compilação TypeScript. |
| AC-09 | Não há uso de variáveis com nomes isolados (ex.: `c`, `x`, `y`, `t`). |
| AC-10 | Não há dados persistidos entre sessões. |
| AC-11 | Todos os tipos do projeto são definidos com `type`, sem uso de `interface`. |
| AC-12 | Excluir uma despesa remove-a da lista e atualiza os totais. |

---

## 8. Fora do Escopo (Backlog)

- Edição de despesas.
- Filtro por categoria na listagem.
- Meta de gastos por categoria.
- Persistência em localStorage ou backend.
- Temas (dark/light) avançados.
- Testes automatizados (a definir no próximo ciclo).

---

## 9. Roadmap Sugerido

1. **MVP (nesta PRD):** cadastro, listagem, resumo por categoria, validações básicas, layout inicial.
2. **Ciclo 2:** exclusão de despesas, edição, filtros e estado vazio refinado.
3. **Ciclo 3:** persistência e evolução da experiência (metas, gráficos).

---

## 10. Referências Rápidas

- Brain dump: `./.plans/brain-dump.md`
- Stack: Vite + TypeScript (`~6.0.2`) + Vite (`^8.3.0`)
- Scripts: `dev`, `build` (`tsc && vite build`), `preview`
