type Tema = "claro" | "escuro";

const CHAVE_TEMA = "painelDespesas.tema";

function lerTemaSalvo(): Tema {
    return localStorage.getItem(CHAVE_TEMA) === "claro" ? "claro" : "escuro";
}

function aplicarTema(tema: Tema, botaoTema: HTMLButtonElement): void {
    document.documentElement.dataset.tema = tema;
    localStorage.setItem(CHAVE_TEMA, tema);
    botaoTema.textContent = tema === "escuro" ? "MODO CLARO" : "MODO ESCURO";
}

export function iniciarTema(botaoTema: HTMLButtonElement): void {
    aplicarTema(lerTemaSalvo(), botaoTema);

    botaoTema.addEventListener("click", () => {
        const novoTema: Tema = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro";
        aplicarTema(novoTema, botaoTema);
    });
}