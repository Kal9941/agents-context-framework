# Agents Context Framework (ACF)

**Project memory for AI coding agents, checked by a linter.**

[![CI](https://img.shields.io/github/actions/workflow/status/Kal9941/agents-context-framework/ci.yml?branch=main&label=CI&logo=github)](https://github.com/Kal9941/agents-context-framework/actions/workflows/ci.yml)
![Templates](https://img.shields.io/badge/Templates-v2.12.0-blueviolet)
![Node.js](https://img.shields.io/badge/Linter-Node%2018%2B-339933?logo=nodedotjs&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

AI coding agents start each session without what the last one learned, and the notes meant to help them go stale. ACF keeps a project's rules, state and history in four Markdown files, loads only the part needed at startup, and fails CI when those files contradict each other. I use it in 11 projects, 8 of them public; the startup part is 53% to 87% smaller than the full memory, measured on 10 of them.

[Quick start](#getting-started) · [What it catches](#what-it-catches) · [Results](#results) · [What is not proven yet](#what-is-not-proven-yet) · [Projects](#projects-using-it)

## What it catches

One of my projects said it had 447 tests in its README and 420 in the memory its agent reads. Nothing caught it, because every place that states the number was updated by hand. I [fixed the number](https://github.com/Kal9941/db-save-the-stickman/pull/3) and turned the mistake into a check. If I write the old 420 in that README today, the linter fails, on my machine and in CI:

```text
$ node .agents/lint-agents.js
…
❌ docs:lint — 1 problem(s):
 - README.md:11 — the count is 447 (PROJECT_CONTEXT.md §1), but this anchored line does not say it; update the line
```

The [linter](templates/lint-agents.js) also fails on a status older than the last delivery, a finished item still in the backlog, a lesson that no index points to, and a startup part that grows past its limit. It compares the documents with each other, not with the code.

Some rules do not hold when they are only written down, so a few come with a [script](templates/guards/):

| Script | What it does |
| :--- | :--- |
| `ask-destructive.js` | The agent stops and asks before a known command that loses work or data |
| `check-tests.js` | Lists, on the pull request, existing tests that were changed, deleted or skipped |
| `check-commits.js` | Fails on a commit message or PR title outside the convention |
| `warn-context.js` | Tells the person, not the model, when a session gets long enough to be expensive |

## How it works

```mermaid
graph LR
    subgraph hot ["Read at the start of a session"]
        A["AGENTS.md<br/>how to work"]
        P["PROJECT_CONTEXT.md<br/>what exists"]
        R["ROADMAP.md<br/>what to do"]
    end
    subgraph cold ["Opened only when the task needs it"]
        L["lessons by topic"]
        I["contracts and test inventory"]
        B["backlog details"]
        H["LOGS.md<br/>what happened"]
    end
    A -->|"Reading map"| L
    P -->|"Reading map"| I
    R -->|"item ID"| B
    R -->|"issue or PR"| H
```

Three of the files have a marker line. What is above it is read at startup, plus any section tagged `[HOT]`; the rest stays closed until a "Read when" column says the task needs it, for example *"before changing any mock"*. `LOGS.md` is only searched. Three commands run the cycle: one [opens the session](docs/skills.md), one files what was learned, one prepares the commit and the pull request.

- [How the memory is loaded](docs/memory.md): the marker, the Reading map, and the sizes measured on each project.
- [59 rules, each with the failure it prevents](docs/rules.md): 32 for every project, 15 for test suites, 12 for code that ships.
- [Request queues between repositories](docs/request-queues.md): how the agents of an app, its database and its test suite ask each other for work without a person relaying messages.

## Results

| Measured | Result | Compared with |
| :--- | :--- | :--- |
| Memory read at startup | 53% to 87% smaller | reading the project's whole memory, on 10 projects ([sizes](docs/memory.md#measured-on-the-production-projects)) |
| Commands the hook would stop to ask about | 50 → 16 | the previous version of the hook, replayed on the same commands from my two busiest days |
| Public projects whose CI runs the test-change check, at v2.11.0 | 0 → 7 of 7 | before the linter warned about scripts that are installed and never called |

ACF itself has **124 tests** <!-- R-COUNT --> for the linter, the scripts and the documentation, run on every pull request.

## Engineering decisions

Cases where a measurement changed the design. The [changelog](CHANGELOG.md) tracks every rule added, changed or removed, with the reason for most changes.

- **My own headline number was wrong.** The linter missed part of what is read at startup, so the savings I published went up to 91%. I fixed the linter, measured again and published 87% ([v2.9.0](CHANGELOG.md#290--2026-12-22)).
- **A safety hook that interrupted too much.** Most of its questions were about temporary folders, or text that only mentioned a command. I replayed real sessions through it and removed those cases ([v2.7.0](CHANGELOG.md#270--2026-12-22)).
- **A check that never ran.** One script had been copied to all 7 public projects and no CI called it. The linter now warns about that ([v2.11.0](CHANGELOG.md#2110--2026-12-23)).
- **Written rules were not enough.** Finished requests stayed in a queue for up to 6 days, although a rule said to archive them. The rule became a check ([v2.4.0](CHANGELOG.md#240--2026-12-20)).

## What is not proven yet

I measured what gets loaded and what the checks catch, not whether agents write better code. [One study](https://arxiv.org/abs/2602.11988) found that context files generally do not raise success rates and add about 20% to the cost. ACF tries to limit that cost by loading only part of the memory, and moves rules into scripts where it can. I have not yet compared the same tasks with and without ACF.

I use it with Claude Code. The memory is plain Markdown and a root `AGENTS.md` points to it, so other agents can read it, but I have not tested them, and two of the scripts are Claude Code hooks.

## Projects using it

Test suites for web, API, mobile and desktop, plus an Android app, its database, a digital wallet and the evaluation of an AI assistant. The tests belong to the projects, not to ACF.

| Project | Tests | Stack & scope |
| :--- | ---: | :--- |
| **[cypress-enterprise-suite](https://github.com/Kal9941/qa-automation-case-studies#1--web-crm-platform--e2e-api-contracts--load)** 🔒 | 1,190 | Web E2E and API contract tests for a React SPA + REST API (Cypress, k6, Zod, Strategy Pattern mocks). |
| **[db-save-the-stickman](https://github.com/Kal9941/db-save-the-stickman)** | 668+ | Supabase/Postgres backend of an Android hangman game: RLS, game RPCs, daily word, rankings, streak, anti-farm and account deletion, covered by pgTAP and `node:test` (Supabase CLI, Postgres, pgTAP). |
| **[app-save-the-stickman](https://github.com/Kal9941/app-save-the-stickman)** | 545+ | Android hangman game: unit tests of the shared game logic and the app layer (Kotlin, Jetpack Compose, Supabase). |
| **[pytest-wallet-api-suite](https://github.com/Kal9941/pytest-wallet-api-suite)** | 462+ | Multi-currency wallet of two services and its suite: unit, integration, API, contract, UI, property and fuzz tests; 921+ executions with parametrized cases and 3 browsers (FastAPI, PostgreSQL, pytest, Testcontainers, Playwright, Pact, Schemathesis). |
| **[llm-assistant-eval-suite](https://github.com/Kal9941/llm-assistant-eval-suite)** | 295+ | Evaluation of an AI support assistant: tests of the assistant and of the evaluation, without a model; its 40 evaluation cases are not counted (promptfoo, Claude, FastAPI, pytest). |
| **[mobile-appium-cucumber-suite](https://github.com/Kal9941/qa-automation-case-studies#2--native-android-app--jetpack-compose)** 🔒 | 198 | Android Compose scenarios against a real backend (Appium, UiAutomator2, WebdriverIO, Cucumber BDD). |
| **[playwright-e2e-suite](https://github.com/Kal9941/playwright-e2e-suite)** | 173+ | Web E2E, API, BDD and framework self-tests; 351+ executions across Chromium, Firefox, WebKit and 2 emulated phones (Playwright, TypeScript, Zod contracts, failure classifier and trace). |
| **[selenium-java-cucumber-suite](https://github.com/Kal9941/selenium-java-cucumber-suite)** | 155+ | Web E2E, accessibility, visual, API and unit tests; 312+ executions across Chrome, Firefox and Edge (Selenium 4, Java 21, Cucumber, REST Assured, JSON Schema, WebDriver BiDi). |
| **[appium-save-the-stickman](https://github.com/Kal9941/appium-save-the-stickman)** | 100+ | Android E2E of the hangman game against the real `dev` database, no mocks (Appium 3, WebdriverIO, Cucumber, UiAutomator2). |
| **[cypress-bdd-suite](https://github.com/Kal9941/cypress-bdd-suite)** | 149+ | Web E2E, REST API, accessibility and visual tests in BDD, plus framework unit tests and a legacy `it()` suite; 310+ executions across Chrome, Firefox and Edge (Cypress, Cucumber, axe, Allure, k6). |
| **[desktop-appium-delphi-suite](https://github.com/Kal9941/qa-automation-case-studies#3--legacy-windows-erp--win32--delphi-vcl)** 🔒 | 24 | Legacy Win32/Delphi VCL desktop automation, including formula calculation checks (Appium, Windows Driver, WebdriverIO, Cucumber BDD). |
| *Public, CI on every repository* | *2,547+* | each count comes from the README of its project |
| *Private, employer (🔒)* | *1,412* | described in the [case studies](https://github.com/Kal9941/qa-automation-case-studies) |
| **Total** | **3,959+** | |

Public counts are from 2026-12-28; private ones are the last recorded in each project. One per test case, with two exceptions: in pgTAP each assertion counts, and in pytest-wallet-api-suite a parametrized test counts once; runs on several browsers or devices are not multiplied. 🔒 = built for an employer: the code is private and the link opens its [case study](https://github.com/Kal9941/qa-automation-case-studies).

## Getting Started

You need Node 18 or later. From the folder of your project:

```bash
git clone --depth 1 https://github.com/Kal9941/agents-context-framework ../agents-context-framework
cp -r ../agents-context-framework/templates .agents
[ -e AGENTS.md ] || cp .agents/root/AGENTS.md .
mkdir -p .claude/skills && cp -r .agents/skills/* .claude/skills/
node .agents/lint-agents.js
```

The fourth command installs the skills for Claude Code. If the project already had an `AGENTS.md` or a `CLAUDE.md`, add the lines of `.agents/root/AGENTS.md` to it.

The first run of the linter fails on purpose: it lists about 50 lines with a `{{PLACEHOLDER}}` to fill in, which you can ask your agent to do, except `{{MERGE_POLICY}}` and, when there is no code yet, `{{STACK}}` and those that depend on it. Then run `/init-project-context`, which asks for the ones left to you (the merge policy and, in a project with no code, the language, framework and test tool), and run the linter again. The [setup guide](docs/setup.md) covers the choice of profile, CI, [the scripts (step 4)](docs/setup.md#4-install-the-guards-optional-recommended), the subagent model, the merge policy and upgrades.

## Author

**Klismam Monteiro** — QA Automation Engineer
* **LinkedIn:** [klismam-monteiro](https://www.linkedin.com/in/klismam-monteiro-17bb37201)
* **GitHub:** [@Kal9941](https://github.com/Kal9941)
* **Email:** [klismammonteiro1994@gmail.com](mailto:klismammonteiro1994@gmail.com)

**License:** distributed under the MIT License — see [LICENSE](LICENSE).
