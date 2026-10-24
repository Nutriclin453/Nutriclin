# Correção da Exportação de PDF da Avaliação Nutricional em Tablets

Esta melhoria elimina o erro **"Falha ao salvar o documento"** ao clicar no botão **Imprimir PDF** em tablets físicos (Android e iPad), garantindo que a Ficha de Avaliação Antropométrica seja gerada e baixada diretamente em formato A4 nítido, independentemente do tamanho da tela ou do gerenciador de impressão do sistema operacional.

### Revisão do Usuário & Decisões Críticas

> [!IMPORTANT]
> Confirme se as escolhas abaixo atendem exatamente ao fluxo esperado no seu atendimento em tablet antes de aplicarmos a correção.

- **Ambiente Confirmado**: Uso em **tablet físico real (Android ou iPad)**, onde o spooler nativo de impressão do sistema falha ao converter containers flexíveis e layouts responsivos intermediários em PDF.
- **Comportamento do Botão Selecionado (Padrão Recomendado)**: Ao tocar em **Imprimir PDF**, o sistema gera e baixa diretamente o arquivo PDF formatado em A4 da Ficha de Avaliação Antropométrica (com suporte nativo de download/abertura no navegador do tablet), evitando a falha do spooler de impressão do Android/iPadOS.
- **Escopo Focado (Padrão Recomendado)**: Alteração concentrada exclusivamente no botão **Imprimir PDF** selecionado na tela de **Avaliações** e na respectiva ficha clínica de saída, preservando o restante do sistema intacto.

---

### 1. Visão Geral & Conceito Central

- **O Que Faz**: Transforma a ação do botão **Imprimir PDF** na tela de Avaliação Nutricional em um exportador direto de documento clínico A4, renderizando a ficha antropométrica completa (cabeçalho profissional, dados do paciente, gasto energético, composição corporal, perímetros, dobras cutâneas e observações) em um arquivo PDF pronto para salvar ou compartilhar no tablet.
- **Público-Alvo / Persona**: Nutricionista esportivo realizando atendimentos presenciais ou consultorias com tablet em mãos, precisando salvar ou enviar imediatamente a ficha antropométrica do paciente sem travamentos.
- **Valor Principal**: Elimina 100% da dependência do gerenciador de impressão nativo do tablet (causador da mensagem *"Falha ao salvar o documento"*) e garante paginação padronizada de 1 a 2 páginas A4 em qualquer dispositivo (PC, tablet ou celular).

---

### 2. Experiência do Usuário & Design Visual

- **Fluxo Principal no Tablet**:
  1. O nutricionista seleciona o paciente e preenche (ou carrega do histórico) os dados antropométricos e dobras cutâneas.
  2. Toca no botão **Imprimir PDF** no cabeçalho da Avaliação Nutricional.
  3. O botão exibe estado imediato de processamento (*"Gerando PDF..."* com ícone animado), impedindo toques duplicados.
  4. A Ficha de Avaliação Antropométrica é capturada em proporção A4 fixa de alta definição e salva automaticamente no dispositivo com nome limpo e padronizado (ex.: `avaliacao_nome_paciente_2026-08-29.pdf`), exibindo confirmação visual discreta na própria tela caso ocorra sucesso ou eventual alerta amigável sem bloqueio.
- **Identidade Visual & Tema**:
  - *Direção Estética*: Painel clínico esportivo de alta precisão no aplicativo (modo escuro/claro do sistema) combinado a um documento editorial limpo em fundo branco puro para o PDF exportado.
  - *Paleta & Atmosfera*: Uso consistente dos tokens de superfície do painel (`--color-surface-container-high`, `--color-outline-variant`, `--color-on-surface` e destaque esmeralda `--color-primary`) no botão interativo; na ficha A4 gerada, fundo branco (`#FFFFFF`), cartões sutis em cinza-gelo (`#F8FAFC`) e acentos clínicos em esmeralda (`#059669` / `#065F46`).
  - *Tipografia & Hierarquia*: Fonte `Manrope` para títulos e leitura clara, combinada ao alinhamento numérico tabular (`tabular-nums`) em todas as métricas antropométricas (peso, IMC, %BF, TDEE, perímetros e dobras) para alinhamento vertical perfeito.
  - *Geometria do Botão & Layout A4*: Botão em linha única (`whitespace-nowrap shrink-0`) com área de toque confortável para tablets ($\ge 44\text{px}$ de altura). Na ficha PDF, grades de 5 colunas fixas para os indicadores antropométricos, evitando que a largura intermediária do tablet (`768px–1023px`) quebre os blocos em 3 páginas fragmentadas.
- **Feedback Interativo & Movimento**:
  - Transição rápida ($\le 200\text{ms}$) de escala ao toque (`active:scale-95`), estado desabilitado claro quando nenhum paciente está selecionado ou durante a exportação, e banner não-intrusivo de feedback em caso de erro de renderização (sem uso de diálogos bloqueantes do navegador).

---

### 3. Decisões de Produto & Trade-Offs

- **Decisão 1: Geração Direta de Arquivo PDF vs. Diálogo Nativo do Sistema (`window.print`)**
  - *Abordagem Escolhida*: Gerar o binário PDF diretamente no cliente a partir da Ficha de Avaliação Antropométrica dedicada e acionar o download direto via Blob URL com nome de arquivo sanitizado (mantendo também as regras `@media print` corrigidas como retaguarda caso o usuário imprima pelo menu do navegador).
  - *Por Quê*: Em tablets Android, o serviço nativo *Print Spooler* falha frequentemente com *"Falha ao salvar o documento"* ao paginar containers com `display: flex`, `overflow: hidden` ou nomes de título com caracteres especiais. O download direto via Blob entrega o arquivo PDF instantaneamente na pasta de Downloads/Arquivos do tablet sem passar pelo spooler defeituoso.
  - *Alternativas Consideradas*: Apenas ajustar o CSS de `@media print` mantendo `window.print()`. Descartado como solução única porque bugs internos do *Print Spooler* em versões específicas do Chrome/Samsung Internet para tablets Android continuam ocorrendo mesmo com CSS limpo.

- **Decisão 2: Container de Captura A4 com Largura Fixa Independente da Tela**
  - *Abordagem Escolhida*: Renderizar a Ficha de Avaliação Antropométrica em um container invisível/off-screen com largura fixa de página A4 (`794px` / `210mm`) e grades explícitas durante a captura do PDF, em vez de depender dos breakpoints responsivos (`md:` / `lg:`) da janela atual do tablet.
  - *Por Quê*: Na resolução de tablet (`768px–1023px`), classes que dependem de telas grandes (`lg:`) não são ativadas, fazendo os cartões de resultados empilharem e esticarem o documento para 3 páginas. Com largura A4 fixa, o PDF sai idêntico no PC, no tablet e no celular.
  - *Alternativas Consideradas*: Capturar o próprio formulário escuro interativo da tela. Descartado porque gera gasto excessivo de tinta/fundo escuro, inclui campos de formulário editáveis e perde a apresentação clínica profissional da ficha com assinatura.

---

### 4. Arquitetura Técnica & Estratégia de Dados

- **Diagrama de Arquitetura e Fluxo de Exportação**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Tela de Avaliação Nutricional                        │
│                                                                         │
│  ┌──────────────────────────────┐     ┌──────────────────────────────┐  │
│  │ Estado do Formulário Clínico │     │ Botão Selecionado:           │  │
│  │ • Paciente, Idade, Gênero    │────▶│ [ Imprimir PDF ]             │  │
│  │ • Peso, Altura, IMC, TDEE    │     │ • Valida paciente ativo      │  │
│  │ • Composição (%BF, Massa)    │     │ • Exibe "Gerando PDF..."     │  │
│  │ • Perímetros, Dobras, Notas  │     └──────────────┬───────────────┘  │
│  └──────────────┬───────────────┘                    │                  │
│                 │                                    ▼                  │
│                 │                     ┌──────────────────────────────┐  │
│                 │                     │ Motor de Exportação PDF      │  │
│                 │                     │ • Monta container A4 fixo    │  │
│                 └────────────────────▶│   (794px, fundo branco)      │  │
│                                       │ • Sanitiza nome do arquivo   │  │
│                                       │ • Converte em Blob PDF (A4)  │  │
│                                       └──────────────┬───────────────┘  │
│                                                      │                  │
│                                                      ▼                  │
│                                       ┌──────────────────────────────┐  │
│                                       │ Entrega Compatível c/ Tablet │  │
│                                       │ • Download direto via âncora │  │
│                                       │   Blob URL (Android / iPad)  │  │
│                                       │ • Fallback limpo sem erro    │  │
│                                       │   de Print Spooler           │  │
│                                       └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Modelo de Dados & Estado**:
  - Nenhuma alteração no banco de dados ou nos registros salvos de pacientes e avaliações.
  - Adição de estado local controlado de exportação (`isGeneratingPdf`) e estado de notificação visual inline (`pdfFeedback`) para informar progresso ou erros sem interromper o preenchimento.
- **Mapeamento Interativo de Componentes & Estados**:
  - **Botão Imprimir PDF (Elemento Focado)**:
    - *Desabilitado*: Quando nenhum paciente está selecionado ou enquanto `isGeneratingPdf` está ativo.
    - *Clique / Toque*: Aciona `handlePrintPdf()`, ativa `isGeneratingPdf = true`, aguarda a renderização completa das fontes e estilos do template A4 dedicado, gera o Blob PDF com margens calibradas e paginação protegida (`page-break-inside: avoid` em cada bloco clínico), dispara o download com nome sanitizado (`avaliacao_<paciente>_<data>.pdf`), revoga a URL temporária de memória e restaura `isGeneratingPdf = false`.
  - **Ficha Clínica A4 & Retaguarda de Impressão**:
    - Mantém os mesmos dados calculados em tempo real (`bmiValue`, `bodyFatValue`, `tdeeValue`, `bodyComposition`, perímetros, 7 dobras e nota do atendimento), estruturados em layout A4 estável tanto para a geração direta do PDF quanto para eventual impressão nativa em navegadores desktop.
