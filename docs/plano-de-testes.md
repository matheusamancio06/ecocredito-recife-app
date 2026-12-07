# Plano de testes: EcoCrédito Recife (contas reais)

- **Data:** 04/12/2026 (caso 6 e testes de API) e 06/12/2026 (demais casos)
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
| 4 | Entrar com senha errada | Entrar com e-mail válido e senha errada | Mensagem genérica, sem dizer se o e-mail existe | Rômulo executou. Com cesarromulo35+cidadao@gmail.com (existe) e senha errada, o app mostrou "E-mail ou senha incorretos." Com cesarromulo35+naoexiste@gmail.com (não existe), mostrou a mesma mensagem. | ✅ | |
| 5 | Entrar com Google como cidadão | Botão Entrar com Google, com conta de cidadão (Cauã) | Aviso de privacidade; saldo zero e extrato vazio | não testado: precisa da conta Google do Cauã | | |
| 6 | Entrar com Google como operador | Entrar com Google com o e-mail de operador (Rômulo) | Cai em Atendimento | Entrei com o Google como Rômulo (Operador) e caí em Atendimento, ponto Cooperativa · São José. | ✅ | |
| 7 | Gestão entra com Google | Matheus entra com Google | Cai em Registros de entulho | Matheus executou, entrando com o Google: caiu em Registros de entulho. | ✅ | |
| 8 | Cidadão abre /gestor | Logado como cidadão, abrir `/gestor` pela barra de endereço | Vai para acesso negado | Rômulo executou, logado com cesarromulo35+cidadao@gmail.com. Ao abrir /gestor, o app me levou para uma página de acesso restrito, com o título "Acesso restrito" e o texto "O seu perfil não tem permissão para abrir esta página." | ✅ | |
| 9 | Esqueci a senha (conta Google) | Criar senha em Minha conta; sair; entrar pelo Google; abrir Minha conta; tentar criar senha nova sem a atual; repetir após 10 min | Permite criar senha nova sem a atual por 10 min; depois a atual volta a ser pedida | não testado: não houve tempo para o caso, que exige esperar 10 min | | |

## Registro de entulho

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 10 | Registrar com foto e ponto no mapa | Cidadão registra entulho com foto e ponto marcado | Aparece como Aberto em Meus registros | Rômulo executou, com a conta cesarromulo35+cidadao@gmail.com. Registrei com uma foto e um ponto no mapa, com [TESTE] nas observações. Em Meus registros apareceu o registro "Macaxeira", 06/12/2026 14:55, protocolo OC-2026-000002, com a situação Aberto. | ✅ | |
| 11 | Registrar sem foto ou sem ponto | Tentar sem foto; tentar sem marcar o ponto | O app recusa | Rômulo executou. Sem foto: o envio foi bloqueado pelo Chrome com o aviso "Selecione um arquivo." (campo obrigatório do formulário). Sem ponto: o app mostrou "Marque no mapa onde está o entulho." Nenhum registro foi criado nas duas tentativas. | ✅ | |
| 12 | Segundo registro a menos de 30 m | Outra conta registra a menos de 30 m do mesmo ponto | Vira confirmação, não um registro novo | não testado: precisa de duas contas de cidadão | | |
| 13 | Baixa como removido, com foto | Gestão dá baixa como removido, com foto | O cidadão vê antes e depois | Matheus executou. Um registro de teste, criado por uma conta de cidadão em janela anônima, recebeu a baixa "Entulho removido", com foto, pela conta de gestão. Na conta do cidadão, o registro passou a aparecer como "Baixado". A conferência das fotos de antes e depois na tela do cidadão não foi anotada. | ✅ | |
| 14 | Baixa "Não procedente" sem motivo | Com foto; sem foto; só com espaços no campo (captura de tela de cada) | O app recusa e pede o motivo | Matheus executou com a conta de gestão, num registro de teste, com "Não procedente" marcado. **Sem foto e sem observação:** o app recusou, com a mensagem do mínimo de 3 caracteres, e o registro continuou aberto. **Depois de digitar o motivo:** a baixa foi dada e o registro ficou "Não procedente". Numa tentativa anterior o registro saiu como "Baixado"; a opção marcada não foi conferida (o formulário abre com "Entulho removido" marcado), então essa tentativa não conta como defeito. **Não testados na tela:** com foto e sem observação, e só com espaços. O caso dos espaços tem teste automático (`repo.test.ts`, observação `" "` recusada). | ✅ | |

## Reciclar e EcoCoins

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 15 | Registrar 3 kg de vidro | Cidadão mostra o QR; operador registra 3 kg de vidro | Saldo sobe 90; extrato mostra Vidro · 3,0 kg | Rômulo executou nos dois aparelhos: cidadão (cesarromulo35+cidadao@gmail.com) no iPhone, operador no computador. O operador digitou o código, escolheu Vidro e 3 kg, e o app mostrou "Entrega registrada, +90 EcoCoins para Rômulo, 3 kg de Vidro". No iPhone, o saldo ficou em 90 EcoCoins e o extrato mostrou "Vidro · 3,0 kg, Cooperativa (São José), 06/12/2026 15:08, +90". | ✅ | |
| 16 | Usar o mesmo código duas vezes | Repetir o código já usado | O app recusa | Rômulo executou. Usei o código 0JDBFTBD6Y para registrar 1 kg de vidro e, logo em seguida, digitei o mesmo código de novo. O app recusou com "Código inválido, expirado ou já utilizado." A mensagem junta os três motivos, mas, como a repetição foi feita segundos depois do uso, a recusa é por código já utilizado. | ✅ | |
| 17 | Código expirado | Copiar o código, deixar a tela de Reciclar parada, esperar mais de 3 min, tentar usar; não gerar outro código | O app recusa | Rômulo executou. Gerei o código VGK82-YJX6T no iPhone e deixei a tela de Reciclar parada, sem gerar outro código. Cerca de 3 minutos depois (tentativa às 15:25), digitei o código no Atendimento e o app recusou com "Código inválido, expirado ou já utilizado." O código nunca tinha sido usado; a mensagem não separa os motivos, e o tempo decorrido (acima dos 2 minutos de validade) aponta para expiração. | ✅ | |
| 18 | Peso 0 ou negativo | Registrar com peso 0 e com peso negativo | O app recusa | Rômulo executou como operador, com um código de cidadão novo. Com peso 0 o botão de confirmar ficou bloqueado, e com peso -1 também. Não foi possível registrar a entrega nos dois casos. | ✅ | |
| 19 | Óleo ou eletrônico na cooperativa | Operador da cooperativa tenta registrar óleo ou eletrônico | O app recusa (ponto só recebe recicláveis) | Rômulo executou como operador no ponto Cooperativa · São José, que mostra "Recebe: Recicláveis (papel, plástico, metal, vidro)". A lista de materiais traz só Alumínio, Plástico / PET, Vidro e Papelão; Óleo de cozinha e Eletrônicos não aparecem como opção. O app não deixa nem tentar registrar esses materiais. | ✅ | |
| 20 | Troca por Capiba | Marcar "Sei que é uma simulação" e trocar | Saldo cai 100; extrato mostra −100 e protocolo SIM-…; Suas Capibas sobe 1 | Rômulo executou, com a conta de cidadão no iPhone, com saldo de 120 EcoCoins. O app mostrou "Troca simulada: 1 Capiba por 100 EcoCoins (protocolo SIM-6E12CFC5). Nenhuma Capiba de verdade foi creditada." Em Minhas trocas apareceu "1 Capiba · −100 EcoCoins, Creditada · simulada, 06/12/2026, 15:36". Suas Capibas passou a mostrar 1 e o saldo ficou em 20 EcoCoins. | ✅ | |
| 21 | Trocar mais do que o saldo | Tentar trocar acima do saldo | O app não permite | Rômulo executou, com a conta de cidadão no iPhone, com saldo de 20 EcoCoins. Em Trocar por Moeda Capiba, o app mostrou "Junte pelo menos 100 EcoCoins reciclando para fazer uma troca. Faltam 80." | ✅ | |

## Conta e privacidade

| Nº | Caso | Passos | Resultado esperado | Resultado obtido | OK? | Issue |
|----|------|--------|--------------------|------------------|-----|-------|
| 22 | Baixar meus dados | Em Minha conta, baixar os dados e abrir o arquivo | Traz o e-mail e não traz senha | Rômulo executou, com a conta cesarromulo35+cidadao@gmail.com. Baixei o arquivo meus-dados-ecocredito-2026-12-06.json e abri. Ele traz o e-mail e os dados da conta (registro OC-2026-000002, duas entregas de vidro, lançamentos +90, +30 e −100, troca SIM-6E12CFC5). Não traz a senha: só aparece "tem_senha": true, e uma observação diz que o sistema guarda apenas um resumo criptográfico. | ✅ | |
| 23 | Trocar a senha | Em Minha conta, trocar a senha | Exige a senha atual | Rômulo executou, com a conta cesarromulo35+cidadao@gmail.com. Com Senha atual vazia, o Chrome barrou o envio com "Preencha este campo." Com a senha atual errada, o app recusou com "A senha atual não confere." Com a senha atual correta, o app mostrou "Senha salva. Os outros aparelhos foram desconectados." | ✅ | |
| 24 | Encerrar a conta | Com conta descartável, encerrar; criar de novo com o mesmo e-mail | Conta nova, zerada | Rômulo executou, com uma conta descartável criada para o teste. Ao encerrar, o app mostrou "Sua conta foi encerrada e seus dados pessoais foram apagados. Obrigado por ter contribuído." Criei a conta de novo com o mesmo e-mail e ela abriu com saldo 0 e sem registros. A conta descartável não tinha saldo nem registros antes de encerrar, então este teste mostra que o e-mail pode ser reaproveitado, mas não prova a remoção de dados. | ✅ | |

## Testes de API (opcional)

| Endereço | Esperado | Obtido |
|----------|----------|--------|
| `/api/materiais` | Responde | Respondeu `"ok":true` com 6 materiais (óleo, eletrônicos, alumínio, PET, vidro, papelão); vidro = 30 EcoCoins por kg |
| `/api/pontos?categoria=ENTULHO&lat=-8.05&lng=-34.9&limite=3` | Responde | Respondeu `"ok":true`, `"total":3`, 3 ecoestações (Torre, Campo Grande, Arruda), ordenadas por distância |
| `/api/carteira` sem login | Erro 401 | Respondeu `"ok":false,"error":"Sessão expirada. Entre de novo."`; status HTTP 401 Unauthorized, conferido no F12 (aba Rede), em janela anônima |

## Defeitos encontrados

Nenhum defeito encontrado nos casos executados. Nenhuma *issue* foi aberta.

## Conclusão

Dos 24 casos, **21 foram executados e passaram** (1, 2, 3, 4, 6, 7, 8, 10, 11, 13, 14 e 15 a 24). Os 3 endereços de API opcionais também responderam como o esperado.

**3 casos não foram testados:**

| Caso | Motivo |
|------|--------|
| 5 | Precisa entrar com a conta Google do Cauã (cidadão) |
| 9 | Exige esperar 10 minutos entre os passos |
| 12 | Precisa de uma segunda conta de cidadão, a menos de 30 m do primeiro registro |

Ressalvas dos casos executados:
- **Caso 13:** confirmado que o cidadão vê o registro como "Baixado" depois da baixa com foto. As fotos de antes e depois não foram conferidas uma a uma na tela.
- **Caso 14:** a recusa foi vista na tela só sem foto e sem observação. As variações "com foto" e "só com espaços" não foram refeitas na tela. O formulário de baixa abre com "Entulho removido" marcado, e quem esquece de trocar para "Não procedente" dá a baixa como removida sem precisar de motivo. Isso é o comportamento projetado, mas é um ponto de atenção de usabilidade.
- **Casos 16 e 17:** o app responde "Código inválido, expirado ou já utilizado." nos dois, sem separar o motivo. O motivo foi deduzido pelo tempo decorrido e pela repetição do código.
- **Caso 24:** a conta descartável não tinha saldo nem registros, então o teste mostra que o e-mail pode ser reaproveitado, mas não prova a remoção de dados.

*Conclusão atualizada pelo Matheus a partir da tabela de resultados.*
