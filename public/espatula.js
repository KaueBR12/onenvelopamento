/* ON Envelopamento — movimento-assinatura: a espátula.
   A rolagem conduz a espátula sobre a foto do "antes"; atrás dela a película fica
   lisa (o "depois"), na frente as bolhas de ar são empurradas até a borda e estouram.
   Tudo é função do progresso da rolagem: rolar para cima desfaz a aplicação. */
(function () {
  "use strict";
  var reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- eco no fechamento: a espátula "aplica" o botão ---------- */
  function armarBotao() {
    var cta = document.querySelector(".cta");
    if (!cta || reduzido) return;
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cta.style.setProperty("--cta-w", (cta.offsetWidth + 20) + "px");
        setTimeout(function () { cta.classList.add("aplicado"); }, 250);
        obs.disconnect();
      });
    }, { threshold: 0.9 });
    obs.observe(cta);
  }

  /* ---------- o pico ----------
     Desempenho: brilho e véu andam junto com a espátula em CSS (sem degradês no canvas);
     o canvas só desenha bolhas (metade no celular, resolução menor); nada roda com a cena
     fora da tela, e nada é escrito no DOM se a rolagem não mudou. */
  function armarPico() {
    var secao = document.getElementById("transformacao");
    if (!secao || reduzido) return;
    var passadas = secao.querySelectorAll(".passada");
    var aplicador = secao.querySelector(".aplicador");
    var tela = secao.querySelector(".bolhas");
    var espatula = secao.querySelector(".espatula");
    var estado = secao.querySelector(".pico-estado");
    var eAntes = estado && estado.querySelector(".e-antes");
    var eDepois = estado && estado.querySelector(".e-depois");
    var eBarra = estado && estado.querySelector(".e-barra");
    var contador = secao.querySelector(".c-atual");
    var ctx = tela.getContext("2d");
    var N = passadas.length;
    var INCLINACAO = 14; // % de largura entre o topo e a base da linha de aplicação
    var celular = matchMedia("(max-width: 860px)").matches;

    // bolhas: posições sorteadas uma vez (determinístico, a rolagem pode voltar)
    var semente = 11;
    function sorteio() { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; }
    var bolhas = [];
    for (var i = 0; i < 46; i++) {
      bolhas.push({ y: sorteio(), nasce: sorteio() * 0.82, frente: 6 + sorteio() * 26, r: 1.6 + Math.pow(sorteio(), 2) * 6.5, fase: sorteio() * 6.28 });
    }
    if (celular) bolhas = bolhas.filter(function (b, k) { return k % 2 === 0; }); // metade no celular

    // barra de progresso: um elemento próprio movido por transform (em vez de variável CSS)
    var barraFill = null;
    if (eBarra) {
      barraFill = document.createElement("span");
      barraFill.style.cssText = "position:absolute;inset:0;background:#000;transform-origin:0 50%;transform:scaleX(0);will-change:transform";
      eBarra.appendChild(barraFill);
      eBarra.classList.add("e-barra-js");
    }

    var w = 0, h = 0, dpr = 1, atual = -1, agendado = false, visivel = false, ultimo = -1, limpo = true;
    var ang = 0, tanAng = 0;
    function medir() {
      var r = aplicador.getBoundingClientRect();
      w = r.width; h = r.height;
      dpr = Math.min(devicePixelRatio || 1, celular ? 1.5 : 2);
      tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
      tanAng = (INCLINACAO / 100 * w) / h;
      ang = Math.atan(tanAng) * 180 / Math.PI;
      ultimo = -1; limpo = false;
    }

    // x da linha de aplicação (px) numa altura y (0..1), para um avanço e (-incl/2 .. 100+incl/2)
    function linhaX(e, y) { return (e + INCLINACAO / 2 - y * INCLINACAO) / 100 * w; }

    function desenhar() {
      agendado = false;
      if (!visivel) return;
      var ret = secao.getBoundingClientRect();
      var percurso = secao.offsetHeight - innerHeight;
      if (percurso <= 0) return;
      var prog = Math.min(Math.max(-ret.top / percurso, 0), 1);
      if (prog === ultimo) return; // nada mudou: não toca no DOM
      ultimo = prog;

      var i = Math.min(Math.floor(prog * N), N - 1);
      var local = prog * N - i;
      var a = Math.min(Math.max((local - 0.1) / 0.6, 0), 1);
      var avanco = a * a * (3 - 2 * a); // 0 → 1 na passada
      var e = -INCLINACAO / 2 + avanco * (100 + INCLINACAO);

      if (i !== atual) {
        passadas.forEach(function (p, k) { p.classList.toggle("ativa", k === i); });
        if (contador) contador.textContent = "0" + (i + 1);
        atual = i;
      }

      // recorte do "depois" pela linha inclinada, direto no elemento (sem variáveis CSS herdadas)
      var depois = passadas[i].querySelector(".depois");
      var xt = linhaX(e, 0), xb = linhaX(e, 1);
      depois.style.clipPath = "polygon(0 0," + xt.toFixed(1) + "px 0," + xb.toFixed(1) + "px 100%,0 100%)";

      if (barraFill) barraFill.style.transform = "scaleX(" + avanco.toFixed(3) + ")";
      if (eAntes) eAntes.style.opacity = (1 - avanco * 0.7).toFixed(2);
      if (eDepois) eDepois.style.opacity = (0.3 + avanco * 0.7).toFixed(2);

      // espátula sobre a linha, inclinada junto com ela (leva o brilho e o véu)
      var trabalhando = avanco > 0.001 && avanco < 0.999;
      espatula.style.transform = "translate3d(" + linhaX(e, 0.5).toFixed(1) + "px,0,0) rotate(" + ang.toFixed(2) + "deg)";
      espatula.style.opacity = trabalhando ? "1" : "0";

      // bolhas empurradas à frente da espátula
      if (!trabalhando) {
        if (!limpo) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tela.width, tela.height); limpo = true; }
        return;
      }
      limpo = false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      for (var k = 0; k < bolhas.length; k++) {
        var b = bolhas[k];
        if (avanco < b.nasce) continue;
        var empurro = (avanco - b.nasce) / (1 - b.nasce); // quanto já foi empurrada
        var x = linhaX(e, b.y) + 10 + b.frente * (1 - empurro * 0.6);
        var limite = w - b.r - 3;
        if (x > limite) x = limite; // acumula na borda...
        var estoura = avanco > 0.94 ? 1 - (avanco - 0.94) / 0.06 : 1; // ...e estoura no fim
        var y = b.y * h + Math.sin(b.fase + avanco * 12) * 2;
        var r = b.r * (0.75 + 0.25 * estoura);
        ctx.globalAlpha = estoura;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283);
        ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, Math.max(r * 0.22, 0.7), 0, 6.283);
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function pedir() { if (!agendado) { agendado = true; requestAnimationFrame(desenhar); } }
    // só trabalha enquanto a seção está (quase) na tela
    new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting;
      if (visivel) pedir();
    }, { rootMargin: "200px 0px" }).observe(secao);

    medir();
    visivel = true; desenhar();
    var r0 = secao.getBoundingClientRect(); visivel = r0.bottom > -200 && r0.top < innerHeight + 200;
    addEventListener("scroll", pedir, { passive: true });
    var larguraAnt = innerWidth;
    addEventListener("resize", function () {
      // no celular a barra de endereço muda a altura ao rolar: só remede se a largura mudar
      if (celular && innerWidth === larguraAnt) { ultimo = -1; pedir(); return; }
      larguraAnt = innerWidth; medir(); pedir();
    });
  }

  function iniciar() { armarPico(); armarBotao(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
