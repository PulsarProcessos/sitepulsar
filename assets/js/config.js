/* ==========================================================
   Configuração do site da Pulsar
   Único arquivo que precisa ser editado para trocar número de
   WhatsApp ou o endereço que recebe os contatos do formulário.
   Veja o CLAUDE.md, seções "WhatsApp" e "Formulário → sistema Pulsar".
   ========================================================== */
window.PULSAR_CONFIG = {
  // Número no formato internacional, só dígitos: 55 + DDD + número.
  whatsappNumero: '5585920026237',

  // Mensagem padrão quando o botão não define uma própria (data-wa).
  whatsappMensagemPadrao: 'Oi! Vi o site da Pulsar e quero saber mais.',

  // O formulário "Sob medida" SEMPRE abre o WhatsApp com a mensagem montada
  // (nome, empresa, telefone, e-mail e pedido).
  // OPCIONAL: preencha com a Edge Function do sistema Pulsar principal para
  // gravar também uma cópia do contato lá. Vazio = só WhatsApp.
  // Exemplo: 'https://SEU-PROJETO.supabase.co/functions/v1/receber-lead'
  leadEndpoint: '',

  // Chave pública (anon) do projeto Supabase do sistema Pulsar.
  // É pública por natureza; a segurança vem das regras da função/RLS.
  supabaseAnonKey: '',

  // De onde o contato veio, gravado junto com o lead.
  origem: 'site-pulsar'
};
