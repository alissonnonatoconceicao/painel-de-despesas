import { defineConfig } from "vite";
import type { Plugin } from "vite";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { createConnection } from "node:net";
import type { ServerResponse } from "node:http";

const PORTA_API: number = Number(process.env.PORTA_API ?? 3333);
const ENDERECO_API = `http://localhost:${PORTA_API}`;

function verificarPortaEmUso(porta: number): Promise<boolean> {
  return new Promise((resolver) => {
    const conexao = createConnection({ port: porta, host: "localhost" });
    conexao.once("connect", () => {
      conexao.end();
      resolver(true);
    });
    conexao.once("error", () => resolver(false));
  });
}

/*
 * Sobe a API (server/index.ts) junto com o "vite" em modo desenvolvimento.
 * Assim não importa como o Vite foi iniciado: a API sempre estará disponível.
 * Se a API já estiver rodando (ex.: "npm run dev:api" em outro terminal), não sobe outra.
 */
function iniciarApiJunto(): Plugin {
  let processoApi: ChildProcess | null = null;

  const encerrarApi = (): void => {
    processoApi?.kill();
    processoApi = null;
  };

  return {
    name: "iniciar-api-junto",
    apply: "serve",
    async configureServer(servidor) {
      if (await verificarPortaEmUso(PORTA_API)) {
        servidor.config.logger.info(`[api] já está rodando em ${ENDERECO_API}`);
        return;
      }

      processoApi = spawn(process.execPath, ["--watch", "server/index.ts"], {
        cwd: import.meta.dirname,
        stdio: "inherit",
      });

      servidor.httpServer?.once("close", encerrarApi);
      process.once("exit", encerrarApi);
    },
  };
}

export default defineConfig({
  plugins: [iniciarApiJunto()],
  server: {
    // Redireciona as chamadas /api para o servidor Express (server/index.ts).
    proxy: {
      "/api": {
        target: ENDERECO_API,
        configure(proxy) {
          // API fora do ar: responde com JSON para o front exibir uma mensagem clara.
          proxy.on("error", (_erro, _requisicao, resposta) => {
            const respostaHttp = resposta as ServerResponse;

            if (respostaHttp.headersSent || typeof respostaHttp.writeHead !== "function") {
              return;
            }

            respostaHttp.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
            respostaHttp.end(
              JSON.stringify({
                mensagem: "Servidor da API indisponível. Reinicie o projeto com \"npm run dev\" e tente novamente.",
              }),
            );
          });
        },
      },
    },
  },
  build: {
    rolldownOptions: {
      input: {
        painel: resolve(import.meta.dirname, "index.html"),
        login: resolve(import.meta.dirname, "login.html"),
      },
    },
  },
});
