# Gerador de Documentos

Modelo pronto para gerar **carteirinhas** e **certificados** em PDF, direto no navegador.
Não tem servidor, banco de dados nem login: tudo roda e fica salvo no próprio navegador de quem usa.

**Abrir online:** https://mecanomaniac.github.io/gerador-documentos/

> **Projeto público e de uso livre.** Qualquer pessoa, igreja, escola, empresa ou associação pode usar,
> copiar, modificar e distribuir, inclusive para fins comerciais, sem pagar nada. Licença [MIT](LICENSE).

## O que faz

- **Carteirinha** no tamanho de documento (85,6 × 54 mm), frente e verso, com foto, cargo, registro,
  validade, assinaturas e QR Code com os dados da pessoa.
  PDF para cartão PVC/gráfica (2 páginas) ou A4 para recortar.
- **Certificado genérico** em A4 deitado: título, nome, texto, cidade, data, registro, carga horária,
  assinaturas e QR Code. Três molduras (clássica, ornamentada, moderna) e duas letras para o nome.
  Vários nomes (um por linha) geram um PDF com uma página para cada, com registros em sequência.
- **Passe diário**: ingresso de 150 × 58 mm com a data em destaque, evento, local, horário, tipo de acesso
  e um canhoto com QR Code que diz para qual dia o passe vale (`VÁLIDO SOMENTE EM dd/mm/aaaa`).
  Número por dia (`PREFIXO-AAAAMMDD-001`). Um por página ou 4 por folha A4; vários nomes geram vários passes.
- **Organização**: nome, logo, 5 combinações de cores ou cores próprias, até 2 assinaturas (com imagem)
  e a numeração automática do registro (`PREFIXO-ANO-0001`).
- **Histórico** do que foi baixado ou impresso, e **backup** em arquivo `.json` para levar para outro computador.

## Exemplo pronto

Na primeira vez que abre, tudo já vem preenchido com o usuário de teste **Flavio Exemplo**, para ver como fica.
Sem foto, a carteirinha mostra uma silhueta genérica (desenho próprio, sem direitos de terceiros).
O botão **Ver exemplo preenchido** traz o exemplo de volta; **Recomeçar com o exemplo** zera tudo.

## Privacidade

Nada é enviado para a internet. Fotos, logos e dados ficam no `localStorage` do navegador.
Quem abrir o link do GitHub começa com o modelo em branco; cada pessoa tem os próprios dados.
Para trocar de computador, use **Salvar backup** e **Restaurar**.

## Usar sem internet

Baixe o projeto (botão **Code → Download ZIP** no GitHub), descompacte e dê dois cliques em `index.html`
(ou em `abrir.bat` no Windows). Funciona offline: as fontes e as bibliotecas estão dentro do projeto.

## Adaptar o modelo

| Arquivo | O que tem |
|---|---|
| `index.html` | telas e formulários |
| `assets/js/documentos.js` | desenho da carteirinha e do certificado (HTML em milímetros) e os temas de cores |
| `assets/css/documentos.css` | estilo dos documentos |
| `assets/js/app.js` | dados salvos, prévia, PDF, impressão, histórico e backup |
| `assets/css/app.css` | estilo das telas |
| `ferramentas/gerar_fontes.py` | embute as fontes em `assets/fonts/fontes.js` (rode se trocar uma fonte) |

## Créditos e licença

**Uso livre.** Este projeto é público e distribuído sob a [licença MIT](LICENSE): pode ser usado, copiado,
modificado e redistribuído por qualquer pessoa, de graça, para qualquer finalidade. O único pedido da licença
é manter o aviso de copyright no código. É oferecido como está, sem garantia.

Criado por [Mecanomaniac](https://github.com/Mecanomaniac). Usa:

- [jsPDF](https://github.com/parallax/jsPDF) (MIT), [html-to-image](https://github.com/bubkoo/html-to-image) (MIT),
  [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).
- Fontes Cinzel, Inter e Great Vibes (SIL Open Font License).
