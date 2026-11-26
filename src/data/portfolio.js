/**
 * DADOS DO PORTFÓLIO DE PROJETOS REAIS
 *
 * Fotos de trabalhos executados pela ON — origem: Instagram @on.envelopamento e pasta src/fotos.
 * Descrições baseadas nas legendas dos posts. REVISAR materiais e detalhes com a equipe.
 *
 * Campos:
 *  - image:   foto do card (a principal)
 *  - gallery: (opcional) fotos extras com rótulo, viram abas no detalhe do projeto.
 *             Se houver um rótulo "Antes", o card ganha o selo "Antes & Depois".
 *
 * Para adicionar um projeto: salve a foto em src/fotos (.webp, até ~1080px de largura) e copie
 * um bloco abaixo. O caminho precisa ser escrito por extenso dentro de new URL(...) para o Vite
 * incluir a foto no build.
 */
const foto = (url) => url.href;

const F = {
  jeepFrente: foto(new URL("../fotos/jeep-laranja-frente.webp", import.meta.url)),
  jeepAplicacao: foto(new URL("../fotos/jeep-aplicacao.webp", import.meta.url)),
  jeepTraseira: foto(new URL("../fotos/jeep-laranja-traseira.webp", import.meta.url)),
  dakoAntes: foto(new URL("../fotos/geladeira-dako-antes.webp", import.meta.url)),
  dakoDepois: foto(new URL("../fotos/geladeira-dako-depois.webp", import.meta.url)),
  balcaoAntes: foto(new URL("../fotos/balcao-refrigerado-antes.webp", import.meta.url)),
  balcaoDepois: foto(new URL("../fotos/balcao-refrigerado-depois.webp", import.meta.url)),
  banheiroAntes: foto(new URL("../fotos/banheiro-antes.webp", import.meta.url)),
  banheiroDepois: foto(new URL("../fotos/banheiro-depois.webp", import.meta.url)),
  pretaAntes: foto(new URL("../fotos/geladeira-preta-antes.webp", import.meta.url)),
  prataDepois: foto(new URL("../fotos/geladeira-prata.webp", import.meta.url)),
  plotagem1: foto(new URL("../fotos/geladeira-plotagem.webp", import.meta.url)),
  plotagem2: foto(new URL("../fotos/geladeira-plotagem-2.webp", import.meta.url)),
  mesa: foto(new URL("../fotos/mesa-redonda.webp", import.meta.url)),
  mesaTextura: foto(new URL("../fotos/mesa-redonda-textura.webp", import.meta.url)),
  picapeFrente: foto(new URL("../fotos/picape-contra-fogo-frente.webp", import.meta.url)),
  picapeTraseira: foto(new URL("../fotos/picape-contra-fogo-traseira.webp", import.meta.url)),
};

export const PORTFOLIO_DATA = [
  {
    id: "proj-jeep",
    title: "Jeep Compass Envelopado em Laranja",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Automotivo",
    image: F.jeepFrente,
    gallery: [
      { label: "Durante a aplicação", src: F.jeepAplicacao },
      { label: "Frente", src: F.jeepFrente },
      { label: "Traseira", src: F.jeepTraseira },
    ],
    description: "Troca total de cor do Jeep Compass de cinza para laranja com envelopamento, sem pintura e preservando a pintura original por baixo.",
    materials: "Vinil automotivo laranja",
    application: "Envelopamento Automotivo"
  },
  {
    id: "proj-geladeira-dako",
    title: "Geladeira Renovada em Prata",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.dakoDepois,
    gallery: [
      { label: "Antes", src: F.dakoAntes },
      { label: "Depois", src: F.dakoDepois },
    ],
    description: "Geladeira branca com marcas de ferrugem renovada com envelopamento prata: visual de nova sem trocar o eletrodoméstico.",
    materials: "Vinil prata",
    application: "Residencial"
  },
  {
    id: "proj-balcao-refrigerado",
    title: "Balcão Refrigerado de Laranja para Branco",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.balcaoDepois,
    gallery: [
      { label: "Antes", src: F.balcaoAntes },
      { label: "Depois", src: F.balcaoDepois },
    ],
    description: "Expositor refrigerado com as laterais laranja envelopado em branco, deixando o equipamento com cara de novo e combinando com a loja.",
    materials: "Vinil branco",
    application: "Comércio"
  },
  {
    id: "proj-banheiro",
    title: "Banheiro Adesivado com Teto em ACM",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.banheiroDepois,
    gallery: [
      { label: "Antes", src: F.banheiroAntes },
      { label: "Depois", src: F.banheiroDepois },
    ],
    description: "Reforma completa sem quebra-quebra: paredes renovadas com adesivo decorativo (textura verde e granilite) e placa de ACM preta no teto.",
    materials: "Adesivo decorativo e placa de ACM",
    application: "Residencial"
  },
  {
    id: "proj-geladeira-preta",
    title: "Geladeira Preta Envelopada em Prata",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.prataDepois,
    gallery: [
      { label: "Antes", src: F.pretaAntes },
      { label: "Depois", src: F.prataDepois },
    ],
    description: "Geladeira preta descascada e marcada renovada com envelopamento prata, com visual de inox.",
    materials: "Vinil prata",
    application: "Residencial"
  },
  {
    id: "proj-geladeira-plotagem",
    title: "Plotagem de Geladeira Personalizada",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.plotagem1,
    gallery: [
      { label: "Lateral", src: F.plotagem1 },
      { label: "Frente", src: F.plotagem2 },
    ],
    description: "Geladeira totalmente renovada com arte personalizada impressa, cobrindo laterais e porta.",
    materials: "Vinil adesivo impresso",
    application: "Residencial & Área Gourmet"
  },
  {
    id: "proj-mesa",
    title: "Mesa Redonda com Vinil Texturizado",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: F.mesa,
    gallery: [
      { label: "Mesa", src: F.mesa },
      { label: "Detalhe da textura", src: F.mesaTextura },
    ],
    description: "Tampo de mesa renovado com vinil texturizado escuro, com acabamento resistente e toque de tecido.",
    materials: "Vinil texturizado",
    application: "Móveis & Comércio"
  },
  {
    id: "proj-padaria",
    title: "Balcão e Portas de Padaria em Araquari",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: foto(new URL("../fotos/padaria-portas-perfurado.webp", import.meta.url)),
    description: "Balcão da nova padaria adesivado todo em preto fosco e portas de vidro com adesivo perfurado, que divulga a marca sem bloquear a visão de dentro para fora.",
    materials: "Vinil preto fosco e adesivo perfurado",
    application: "Comércio"
  },
  {
    id: "proj-picape",
    title: "Adesivação Parcial de Picape — Contra Fogo",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Automotivo",
    image: F.picapeFrente,
    gallery: [
      { label: "Frente", src: F.picapeFrente },
      { label: "Traseira", src: F.picapeTraseira },
    ],
    description: "Aplicação de adesivo parcial com a identidade da Contra Fogo nas portas, capô e caçamba. Serviço de aplicação terceirizado.",
    materials: "Vinil adesivo",
    application: "Identificação de Frota"
  },
  {
    id: "proj-elevador",
    title: "Elevadores Adesivados em Preto Fosco",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: foto(new URL("../fotos/elevador-preto-fosco.webp", import.meta.url)),
    description: "Portas de elevador renovadas com adesivo preto fosco, visual moderno sem pintura.",
    materials: "Vinil preto fosco",
    application: "Condomínios & Prédios Comerciais"
  },
  {
    id: "proj-guitarra",
    title: "Guitarra Envelopada em Amadeirado",
    category: "Envelopamento",
    categoryLabel: "Envelopamento Decorativo",
    image: foto(new URL("../fotos/guitarra-amadeirada.webp", import.meta.url)),
    description: "Corpo da guitarra envelopado com vinil de textura amadeirada, mudando totalmente o visual do instrumento.",
    materials: "Vinil amadeirado",
    application: "Personalização"
  },
  {
    id: "proj-vitrine",
    title: "Adesivo de Propaganda para Vitrine",
    category: "Comunicacao-Visual",
    categoryLabel: "Comunicação Visual",
    image: foto(new URL("../fotos/vitrine-espaco-vip.webp", import.meta.url)),
    description: "Vitrine do salão Espaço VIP com arte de divulgação dos serviços, contato e redes sociais.",
    materials: "Adesivo impresso",
    application: "Salão de Beleza"
  },
  {
    id: "proj-moto",
    title: "Recorte de Adesivos Refletivos para Moto",
    category: "Plotter",
    categoryLabel: "Plotter de Recorte",
    image: foto(new URL("../fotos/moto-refletivos.webp", import.meta.url)),
    description: "Faixas e grafismos recortados em adesivo refletivo, que personalizam a moto e aumentam a visibilidade à noite.",
    materials: "Vinil refletivo recortado",
    application: "Motocicletas"
  },
  {
    id: "proj-la-brasa",
    title: "Manutenção de Letreiro — Troca de LEDs",
    category: "Letras-Caixa",
    categoryLabel: "Fachadas & Letreiros",
    image: foto(new URL("../fotos/fachada-la-brasa.webp", import.meta.url)),
    description: "Manutenção da fachada iluminada da La Brasa Burger com troca dos LEDs, devolvendo o brilho e a leitura do letreiro à noite.",
    materials: "Módulos de LED",
    application: "Manutenção de Fachadas"
  },
  {
    id: "proj-tambor",
    title: "Tambor Personalizado — ODRENOVO",
    category: "Plotter",
    categoryLabel: "Plotter de Recorte",
    image: foto(new URL("../fotos/tambor-odrenovo.webp", import.meta.url)),
    description: "Tambor decorativo com a marca do evento ODRENOVO em letras recortadas, usado como peça de cenário no palco.",
    materials: "Vinil adesivo recortado",
    application: "Cenografia para Eventos"
  }
];

export const PORTFOLIO_CATEGORIES = [
  { id: "all", label: "Todos os Projetos" },
  { id: "Envelopamento", label: "Envelopamento" },
  { id: "Impressao-3D", label: "Impressão 3D" },
  { id: "Plotter", label: "Plotter de Recorte" },
  { id: "Letras-Caixa", label: "Fachadas & Letreiros" },
  { id: "Comunicacao-Visual", label: "Comunicação Visual" }
];
