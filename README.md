# Calculadora de Notas CEC

Criei esta calculadora para ajudar meus alunos do Centro Educacional Cozzolino a entender suas notas, calcular quanto precisam tirar nas próximas avaliações e escolher quais disciplinas priorizar nos estudos.

[**Abrir a Calculadora CEC**](https://gustavopareschi.github.io/calculadora-cec/)

## Como usar

1. Abra **Perfil** e selecione sua série. Nome e turma são opcionais.
2. Abra **Disciplinas**, escolha uma matéria e preencha as notas dos três primeiros bimestres.
3. Confira a meta do 4º bimestre. Informe SIM, PH e Conceito para calcular quanto precisa tirar na prova. Preencha também a nota da prova se quiser simular o bimestre e a média anual.
4. Volte ao **Início** para ver as prioridades de estudo. Toque em uma disciplina destacada para abrir suas notas.
5. Use **Editar** dentro de uma disciplina para mudar o nome, a média anual, os pesos bimestrais ou os fatores de SIM, PH, Conceito e Prova. O botão **Restaurar padrão** preenche os valores de referência. Salve para aplicar.

## Séries e disciplinas

| Série | Lista inicial |
| --- | --- |
| 9º ano EF | Nove disciplinas sugeridas, incluindo Ciências e Matemática. |
| 1º ano EM | Lista inicial baseada nas disciplinas do 2º ano. |
| 2º ano EM | As 15 disciplinas que já estavam cadastradas no projeto. |
| 3º ano EM | A lista do 2º ano com Química 1 e Química 2 no lugar de Química. |

As notas e disciplinas são guardadas por série. É possível acrescentar, editar e excluir disciplinas. Em **Perfil**, o botão **Adicionar disciplinas da série** repõe itens ausentes da lista inicial. Para o 9º, 1º e 3º ano, a calculadora usa provisoriamente o padrão do 2º ano. Confira os critérios aplicáveis com seu professor.

## Critérios e simulações

A média anual de referência é **6,0**, com pesos **1, 2, 3 e 4**. SIM, PH e Conceito entram com fator **0,5** cada. A prova entra com fator **1**.

```text
Meta do 4º BIM = (60 − N1 − 2 × N2 − 3 × N3) ÷ 4
Meta da prova = Meta exata do 4º BIM − (SIM + PH + Conceito) ÷ 2
4º BIM simulado = (SIM + PH + Conceito) ÷ 2 + Prova
Média anual simulada = (N1 + 2 × N2 + 3 × N3 + 4 × N4) ÷ 10
```

As metas exibidas têm mínimo zero e são arredondadas para cima em décimos. Com notas **5,2**, **6,4** e **5,6**, a meta do bimestre é **6,3**. Com SIM **3,0**, PH **3,3** e Conceito **1,0**, a meta exata da prova é **2,65**, exibida como **2,7** para planejamento.

O painel sinaliza **atenção** a partir de uma meta exibida de 7,0 ou quando a média simulada fica abaixo do valor de referência. Uma meta bimestral superior a 10 é **crítica** pela média direta. Consulte o boletim e as orientações da escola para resultados oficiais, recuperação e frequência.

## Privacidade e execução

O site usa HTML, CSS e JavaScript, funciona no celular e no computador e pode ser executado localmente abrindo `index.html`. As notas ficam no armazenamento do navegador. Em **Dados**, exporte um backup JSON para transferir seus registros para outro aparelho ou restaurá-los depois.

**Prof. Gustavo Pareschi**
Centro Educacional Cozzolino
