# 🤖 Agents Context Framework (ACF)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![AI Engineering](https://img.shields.io/badge/AI%20Engineering-Agent%20Memory%20%26%20Governance-blueviolet?style=for-the-badge)](#)
[![Hot/Cold Context](https://img.shields.io/badge/Architecture-Hot%2FCold%20Context%20Loading-green?style=for-the-badge)](#-arquitetura-quente--frio)
[![Zero Token Waste](https://img.shields.io/badge/Optimization-80%25%20Token%20Reduction-brightgreen?style=for-the-badge)](#)

> **Metodologia e Arquitetura Operacional para Engenharia de Software e QA Assistidos por Agentes de IA** (Antigravity, Claude Code, Cursor, Copilot Workspace).

---

## 📌 Por que o Agents Context Framework?

Modelos de linguagem (LLMs) trabalhando como agentes de codificação enfrentam três problemas críticos em codebases reais:
1. **Explosão de Contexto (Token Bloat):** Jogar arquivos inteiros de arquitetura ou documentação esgota a janela de contexto e dilui a atenção do modelo.
2. **Alucinação de Estado e Regras:** Agentes esquecem o que já foi decidido ou recriam testes/cenários que foram removidos intencionalmente.
3. **Ausência de Rastreabilidade Canônica:** Diferentes sessões de agente divergem em estilo, convenções de código e diagnóstico de erros.

O **Agents Context Framework (ACF)** resolve isso estabelecendo uma **memória externa persistente**, estruturada em quatro pilares sob o padrão **Quente/Frio**, garantindo economia de mais de 80% de tokens por turno e precisão determinística.

---

## 🏗️ Arquitetura Quente × Frio

Cada documento mestre na pasta `.agents/` é estritamente particionado:

```mermaid
graph TD
    subgraph "Abertura de Sessão (Quente: ~15k-25k tokens)"
        H1[AGENTS.md<br/>Checklist Operacional & Regras R-*]
        H2[PROJECT_CONTEXT.md<br/>Stack, Contratos & Índices Canônicos]
        H3[ROADMAP.md<br/>Backlog Ativo & Checkpoints]
    end

    subgraph "Consulta Sob Demanda (Frio: Grep Direcionado)"
        F1[AGENTS.md Frio<br/>Lições de Mocks, Heurísticas de Seletores]
        F2[PROJECT_CONTEXT.md Frio<br/>Inventário Linha a Linha L: & Regras de Negócio]
        F3[HISTORICO.md<br/>Log de Homologações & Changelog Executivo]
    end

    H1 -->|Grep pelo Mapa| F1
    H2 -->|Grep pelo Índice| F2
    H3 -->|Grep por Issue/PR| F3
```

* **Zona Quente (`<!-- fim-quente -->`):** Contém estritamente o necessário para orientar a próxima ação do agente (regras operacionais, âncoras estáveis `[R-*]`, status do backlog e índices). Lido automaticamente no bootstrap.
* **Zona Fria (Abaixo do marcador):** Detalhes exaustivos, inventários com números de linha reais (`L:`), lições aprendidas e histórico. O agente só abre a seção fria específica através de busca direcionada (`Grep`) guiada pelo **Mapa de Leitura**.

---

## 🏛️ Os 4 Pilares da Memória Persistente

| Arquivo | Responsabilidade | Regra de Ouro |
| :--- | :--- | :--- |
| **`AGENTS.md`** | **Como trabalhar.** Regras operacionais de escrita de código/teste, disciplina, orçamento de diagnóstico e taxonomia de erros. | Âncoras estáveis `[R-*]`. Nunca cite "seção N". |
| **`PROJECT_CONTEXT.md`** | **O que existe.** Arquitetura, variáveis de ambiente, contratos de API e inventário canônico de testes (`L:`). | Fonte única da verdade sobre o sistema sob teste. |
| **`ROADMAP.md`** | **O que fazer.** Backlog priorizado (P0, P1, P2), itens em andamento e checkpoints de segurança. | Backlog estruturado em tabela para triagem instantânea. |
| **`HISTORICO.md`** | **O que já aconteceu.** Registro datado de homologações, entregas e decisões de descarte. | Consultas estritas por Grep de issue/PR/feature. |

---

## 🛠️ Instalação em Qualquer Repositório

### 1. Copiar os templates para a raiz do seu projeto:
```bash
cp -r templates/ .agents/
```

### 2. Validação Contínua com Linter de Governança:
O framework inclui um validador mecânico (`scripts/lint-agents.js`) que garante que agentes não quebrem a integridade da base:
* Falha se faltar o marcador `<!-- fim-quente -->`.
* Falha se a zona quente exceder o teto estrito de tokens/linhas.
* Falha se linhas ultrapassarem o limite de leitura segura por stream.

Adicione ao seu `package.json`:
```json
{
  "scripts": {
    "docs:lint": "node .agents/lint-agents.js"
  }
}
```

---

## 🌟 Casos de Uso Reais

Este framework é o alicerce operacional dos seguintes projetos de referência:
* [cypress-enterprise-suite](https://github.com/Kal9941/cypress-enterprise-suite) — Governança de 1.190+ testes E2E e API REST.
* [mobile-appium-cucumber-suite](https://github.com/Kal9941/mobile-appium-cucumber-suite) — Governança de 198 cenários mobile Android/Compose.
* [desktop-appium-delphi-suite](https://github.com/Kal9941/desktop-appium-delphi-suite) — Automação de legados Win32/Delphi VCL.

---

## 📄 Licença
Distribuído sob licença MIT. Criado por [Klismam Monteiro](https://github.com/Kal9941).
