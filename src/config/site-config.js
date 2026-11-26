/**
 * CONFIGURAÇÃO CENTRAL DO SITE & WHATSAPP
 * Sincronizado com os dados oficiais da marca ON Envelopamento & Fabricação.
 */
export const SITE_CONFIG = {
  companyName: "ON Envelopamento & Fabricação",
  shortName: "ON",
  tagline: "Não Pinte, Envelope. Envelopamento, Comunicação Visual & Fabricação Sob Medida.",
  
  // WhatsApp oficial da ON Envelopamento
  whatsappNumber: "5547984405428",
  whatsappDisplay: "(47) 98440-5428",
  
  email: "contato@onenvelopamento.com.br",
  address: "Atendimento em Araquari e região | Santa Catarina",
  location: "Araquari, SC",
  openingHours: "Segunda a Sexta: 08h30 às 18h00 | Sábados: 09h00 às 13h00",
  
  instagram: "https://www.instagram.com/on.envelopamento/",
  
  // Mensagens pré-programadas para o WhatsApp por contexto
  whatsappMessages: {
    default: "Olá! Gostaria de falar com a ON e solicitar um orçamento.",
    hero: "Olá! Vi o site e quero solicitar um orçamento para o meu projeto.",
    envelopamento: "Olá! Gostaria de solicitar um orçamento para Envelopamento (geladeira, móveis, parede ou veículo).",
    impressao3D: "Olá! Gostaria de solicitar um orçamento para Impressão 3D.",
    plotter: "Olá! Gostaria de solicitar um orçamento para Plotter de Recorte / Adesivos.",
    letrasCaixa: "Olá! Gostaria de solicitar um orçamento para Letras-Caixa / Fachada.",
    comunicacaoVisual: "Olá! Gostaria de solicitar um orçamento de Comunicação Visual / Placas.",
    semArquivo: "Olá! Tenho uma ideia/foto de referência mas não tenho arquivo pronto. Podem me ajudar?",
    empresas: "Olá! Gostaria de um orçamento de comunicação visual, fachadas ou frotas para minha empresa.",
    particulares: "Olá! Gostaria de criar um projeto personalizado sob medida com vocês."
  },

  // Função utilitária para gerar link de WhatsApp com texto codificado
  getWhatsAppUrl(messageKeyOrCustomText) {
    const text = this.whatsappMessages[messageKeyOrCustomText] || messageKeyOrCustomText || this.whatsappMessages.default;
    return `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }
};
