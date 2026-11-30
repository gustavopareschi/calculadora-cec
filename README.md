# Calculadora de Notas — CEC

> Um projeto do Prof. Gustavo Pareschi para ajudar seus alunos a acompanhar o desempenho escolar e planejar os estudos.

[**Acessar a calculadora**](https://gustavopareschi.github.io/calculadora-cec/)

## Sobre o projeto

A Calculadora de Notas CEC é uma iniciativa pedagógica desenvolvida para os alunos do Centro Educacional Cozzolino. A proposta é transformar os critérios de cálculo das médias em uma ferramenta simples e acessível, permitindo que cada estudante compreenda quanto precisa tirar nas próximas avaliações e identifique as disciplinas que exigem maior atenção.

Mais do que calcular notas, o projeto busca incentivar a autonomia, a organização, o planejamento dos estudos e o acompanhamento contínuo da aprendizagem.

## Funcionalidades

- Cadastro do aluno, série e turma.
- Disciplinas predefinidas para o 2º ano do Ensino Médio, com opção de cadastrar, editar e excluir disciplinas.
- Cálculo da nota necessária no quarto bimestre e na prova.
- Simulação de resultados e média anual.
- Dashboard com prioridades de estudo, metas baixas, disciplinas em atenção e situações críticas.
- Salvamento automático no navegador com LocalStorage.
- Exportação e importação de backups.
- Interface responsiva para celulares, tablets e computadores.

## Como utilizar

1. Abra o site e informe sua série.
2. Selecione ou cadastre suas disciplinas.
3. Preencha as notas dos três primeiros bimestres.
4. Confira a meta necessária no quarto bimestre.
5. Informe as notas de SIM, PH e Conceito para calcular a meta da prova.
6. Use o painel de desempenho para organizar suas prioridades de estudo.

## Critérios de cálculo — 2º ano do Ensino Médio

A média anual de referência é 6,0, com pesos 1, 2, 3 e 4 nos respectivos bimestres.

```text
Meta 4º BIM = (60 - N1 - 2 × N2 - 3 × N3) / 4
Meta PROVA = Meta 4º BIM - (SIM + PH + Conceito) / 2
4º BIM simulado = (SIM + PH + Conceito) / 2 + Prova
Média anual simulada = (N1 + 2 × N2 + 3 × N3 + 4 × N4) / 10
```

Exemplo: notas 5,2; 6,4; 5,6 nos três primeiros bimestres resultam em meta 6,3 no quarto bimestre. Com SIM 3,0, PH 3,3 e Conceito 1,0, a meta exata da prova é 2,65 (2,7 para planejamento em décimos).

O sistema usa arredondamento conservador nas metas exibidas. Os indicadores de atenção são orientações pedagógicas e não substituem o boletim, os critérios de recuperação, frequência e aprovação oficiais da escola.

## Séries atendidas

| Série | Situação |
| --- | --- |
| 9º ano EF | Estrutura preparada; critérios pendentes |
| 1º ano EM | Estrutura preparada; critérios pendentes |
| 2º ano EM | Fórmulas e 15 disciplinas implementadas |
| 3º ano EM | Estrutura preparada; critérios pendentes |

## Privacidade e tecnologia

A aplicação utiliza HTML, CSS e JavaScript, sem login, banco de dados ou servidor de aplicação. As notas e os dados preenchidos ficam armazenados no navegador do aluno, por meio de LocalStorage. Não são enviados pela aplicação ao professor ou ao GitHub. Se o aluno mudar de dispositivo ou limpar os dados do site, poderá perder os registros; recomenda-se exportar um backup.

O projeto é hospedado gratuitamente pelo GitHub Pages. Para executar localmente, basta abrir o arquivo `index.html` em um navegador moderno.

## Autoria

**Prof. Gustavo Pareschi**

Projeto educacional criado para auxiliar meus alunos do Centro Educacional Cozzolino a compreender suas notas, organizar os estudos e acompanhar sua evolução escolar.

*Cada nota é uma oportunidade de aprender, evoluir e conquistar novos resultados.*

Ferramenta de apoio pedagógico, não substitui os registros ou comunicados oficiais da escola.
