# ADR-0002 — Estilo arquitetural inicial

- **Estado:** Proposed
- **Data:** 2026-11-28

## Contexto

O projeto precisa entregar uma aplicação Full Stack funcional com vários domínios de negócio, integração externa, persistência, testes e documentação. A entrega é um desafio técnico com prazo e escopo limitados.

## Alternativas consideradas

- Monólito modular.
- Microserviços independentes.
- Arquitetura distribuída com serviços separados por domínio desde o início.

## Decisão proposta

Adotar um monólito modular, com fronteiras explícitas entre domínios e separação entre apresentação, aplicação, domínio e infraestrutura. A decisão será confirmada após a seleção da stack e a criação do esqueleto executável.

## Consequências

- Menor complexidade operacional e de deploy.
- Transações e consistência entre módulos mais simples.
- Testes e desenvolvimento locais mais diretos.
- Necessidade de proteger fronteiras internas para evitar acoplamento.
- Extração futura de serviços só será considerada diante de necessidade mensurável.

## Revisão

Revisar após o esqueleto inicial e quando requisitos concretos demonstrarem necessidade de isolamento operacional, escala independente ou deploy separado.
