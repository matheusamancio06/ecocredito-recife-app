# Plano de testes: EcoCrédito Recife (contas reais)

- **Data:** 04/12/2026
- **Site:** https://ecocredito-recife-app.vercel.app
- **Computador:** Chrome 157.0.8103.79 (64 bits) no Windows
- **Celular:** iPhone 15, Chrome para iOS
- **Testadores:** Rômulo (operador), Cauã (cidadão), Matheus (gestão)
- **Verificação inicial:** `/api/saude` respondeu `"ok":true`, `"banco":"ok"`, migração 3 de 3.
- **Dados de teste:** nas observações dos registros, escrevi `[TESTE]` no começo.

> Em "Resultado obtido" está o que realmente apareceu na tela. Casos não feitos ficam como "não testado" com o motivo.

## Conta e acesso

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 1 | Criar conta com e-mail e senha | Em Criar conta, preencher e-mail novo e senha forte | Cai na área do cidadão, com saldo zero | Rômulo executou. Criei a conta com cesarromulo35+cidadao@gmail.com e caí em Meus registros (área do cidadão), com o menu Registrar entulho, Meus registros e Reciclar. Em Reciclar, o saldo mostrou 0 EcoCoins. | ✅ | |
| 2 | Criar conta com e-mail já usado | Repetir o cadastro com o mesmo e-mail | O app recusa | Rômulo executou. Repeti o cadastro com cesarromulo35+cidadao@gmail.com e o app recusou, com a mensagem "Já existe uma conta com este e-mail. Entre com ele ou use o botão do Google." Nenhuma conta nova foi criada. | ✅ | |
| 3 | Senha curta ou fraca | Criar conta com a senha `1234567890` | O app recusa e explica | Rômulo executou. Usei cesarromulo35+senhafraca@gmail.com com a senha 1234567890 (10 caracteres, com o aviso de privacidade marcado). O app recusou e mostrou "Essa senha é fácil de adivinhar. Escolha outra." | ✅ | |
|| 4 | Entrar com senha errada | Entrar com e-mail válido e senha errada | Mensagem genérica, sem dizer se o e-mail existe | Rômulo executou. Com cesarromulo35+cidadao@gmail.com (existe) e senha errada, o app mostrou "E-mail ou senha incorretos." Com cesarromulo35+naoexiste@gmail.com (não existe), mostrou a mesma mensagem. | ✅ | |
| 5 | Entrar com Google como cidadão | Botão Entrar com Google, com conta de cidadão (Cauã) | Aviso de privacidade; saldo zero e extrato vazio | não testado: precisa da conta Google do Cauã | | |
| 6 | Entrar com Google como operador | Entrar com Google com o e-mail de operador (Rômulo) | Cai em Atendimento | Entrei com o Google como Rômulo (Operador) e caí em Atendimento, ponto Cooperativa · São José. | ✅ | |
| 7 | Gestão entra com Google | Matheus entra com Google | Cai em Registros de entulho | não testado: só o Matheus tem a conta de gestão | | |
| 8 | Cidadão abre /gestor | Logado como cidadão, abrir `/gestor` pela barra de endereço | Vai para acesso negado | Rômulo executou, logado com cesarromulo35+cidadao@gmail.com. Ao abrir /gestor, o app me levou para uma página de acesso restrito, com o título "Acesso restrito" e o texto "O seu perfil não tem permissão para abrir esta página." | ✅ | |
| 9 | Esqueci a senha (conta Google) | Criar senha em Minha conta; sair; entrar pelo Google; abrir Minha conta; tentar criar senha nova sem a atual; repetir após 10 min | Permite criar senha nova sem a atual por 10 min; depois a atual volta a ser pedida | não testado: não houve tempo para o caso, que exige esperar 10 min | | |

## Registro de entulho

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 10 | Registrar com foto e ponto no mapa | Cidadão registra entulho com foto e ponto marcado | Aparece como Aberto em Meus registros | Rômulo executou, com a conta cesarromulo35+cidadao@gmail.com. Registrei com uma foto e um ponto no mapa, com [TESTE] nas observações. Em Meus registros apareceu o registro "Macaxeira", 06/12/2026 14:55, protocolo OC-2026-000002, com a situação Aberto. | ✅ | |
| 11 | Registrar sem foto ou sem ponto | Tentar sem foto; tentar sem marcar o ponto | O app recusa | Rômulo executou. Sem foto: o envio foi bloqueado pelo Chrome com o aviso "Selecione um arquivo." (campo obrigatório do formulário). Sem ponto: o app mostrou "Marque no mapa onde está o entulho." Nenhum registro foi criado nas duas tentativas. | ✅ | |
| 12 | Segundo registro a menos de 30 m | Outra conta registra a menos de 30 m do mesmo ponto | Vira confirmação, não um registro novo | não testado: precisa de duas contas de cidadão | | |
| 13 | Baixa como removido, com foto | Gestão dá baixa como removido, com foto | O cidadão vê antes e depois | não testado: só o Matheus tem a conta de gestão | | |
| 14 | Baixa "Não procedente" sem motivo | Com foto; sem foto; só com espaços no campo (captura de tela de cada) | O app recusa e pede o motivo | não testado: só o Matheus tem a conta de gestão | | |

## Reciclar e EcoCoins

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 15 | Registrar 3 kg de vidro | Cidadão mostra o QR; operador registra 3 kg de vidro | Saldo sobe 90; extrato mostra Vidro · 3,0 kg | não testado: precisa de um cidadão mostrando o QR | | |
| 16 | Usar o mesmo código duas vezes | Repetir o código já usado | O app recusa | não testado: precisa de um código de cidadão | | |
| 17 | Código expirado | Copiar o código, deixar a tela de Reciclar parada, esperar mais de 3 min, tentar usar; não gerar outro código | O app recusa | não testado: precisa de um código de cidadão | | |
| 18 | Peso 0 ou negativo | Registrar com peso 0 e com peso negativo | O app recusa | não testado: precisa de um código de cidadão | | |
| 19 | Óleo ou eletrônico na cooperativa | Operador da cooperativa tenta registrar óleo ou eletrônico | O app recusa (ponto só recebe recicláveis) | não testado: precisa de um código de cidadão | | |
| 20 | Troca por Capiba | Marcar "Sei que é uma simulação" e trocar | Saldo cai 100; extrato mostra −100 e protocolo SIM-…; Suas Capibas sobe 1 | não testado: não tenho conta de cidadão com saldo | | |
| 21 | Trocar mais do que o saldo | Tentar trocar acima do saldo | O app não permite | não testado: não tenho conta de cidadão | | |

## Conta e privacidade

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 22 | Baixar meus dados | Em Minha conta, baixar os dados e abrir o arquivo | Traz o e-mail e não traz senha | não testado: não tenho conta de cidadão | | |
| 23 | Trocar a senha | Em Minha conta, trocar a senha | Exige a senha atual | não testado: não tenho conta com senha | | |
| 24 | Encerrar a conta | Com conta descartável, encerrar; criar de novo com o mesmo e-mail | Conta nova, zerada | não testado: não tenho conta descartável | | |

## Testes de API (opcional)

| Endereço | Esperado | Obtido |
|----------|----------|--------|
| `/api/materiais` | Responde | Respondeu `"ok":true` com 6 materiais (óleo, eletrônicos, alumínio, PET, vidro, papelão); vidro = 30 EcoCoins por kg |
| `/api/pontos?categoria=ENTULHO&lat=-8.05&lng=-34.9&limite=3` | Responde | Respondeu `"ok":true`, `"total":3`, 3 ecoestações (Torre, Campo Grande, Arruda), ordenadas por distância |
| `/api/carteira` sem login | Erro 401 | Respondeu `"ok":false,"error":"Sessão expirada. Entre de novo."`; status HTTP 401 Unauthorized, conferido no F12 (aba Rede), em janela anônima |

## Defeitos encontrados

Não achei defeito. Só testei o caso 6, que passou, então isso não diz nada sobre os outros 23.

## Conclusão

Dos 24 casos, 1 foi testado e passou (caso 6). Também testei os 3 endereços de API opcionais, que responderam como o esperado. Os outros 23 casos ficaram como "não testado": eu só tinha acesso à conta de operador e não tinha conta de cidadão nem de gestão. Esses casos precisam ser feitos com o Cauã (cidadão) e o Matheus (gestão).