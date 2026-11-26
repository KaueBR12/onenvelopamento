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

  /* ---------- o pico ---------- */
  function armarPico() {
    var secao = document.getElementById("transformacao");
    if (!secao || reduzido) return;
    var passadas = secao.querySelectorAll(".passada");
    var aplicador = secao.querySelector(".aplicador");
    var tela = secao.querySelector(".bolhas");
    var espatula = secao.querySelector(".espatula");
    var estado = secao.querySelector(".pico-estado");
    var contador = secao.querySelector(".c-atual");
    var ctx = tela.getContext("2d");
    var N = passadas.length;
    var INCLINACAO = 14; // % de largura entre o topo e a base da linha de aplicação

    // bolhas: posições sorteadas uma vez (determinístico, a rolagem pode voltar)
    var semente = 11;
    function sorteio() { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; }
    var bolhas = [];
    for (var i = 0; i < 46; i++) {
      bolhas.push({ y: sorteio(), nasce: sorteio() * 0.82, frente: 6 + sorteio() * 26, r: 1.6 + Math.pow(sorteio(), 2) * 6.5, fase: sorteio() * 6.28 });
    }

    var w = 0, h = 0, dpr = 1, atual = -1, agendado = false;
    function medir() {
      var r = aplicador.getBoundingClientRect();
      w = r.width; h = r.height;
      dpr = Math.min(devicePixelRatio || 1, 2);
      tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
    }

    // x da linha de aplicação (px) numa altura y (0..1), para um avanço e (-incl/2 .. 100+incl/2)
    function linhaX(e, y) { return (e + INCLINACAO / 2 - y * INCLINACAO) / 100 * w; }

    function desenhar() {
      agendado = false;
      var ret = secao.getBoundingClientRect();
      var percurso = secao.offsetHeight - innerHeight;
      if (percurso <= 0) return;
      var prog = Math.min(Math.max(-ret.top / percurso, 0), 1);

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
      var depois = passadas[i].querySelector(".depois");
      depois.style.setProperty("--topo", (e + INCLINACAO / 2) + "%");
      depois.style.setProperty("--base", (e - INCLINACAO / 2) + "%");
      estado.style.setProperty("--w", avanco.toFixed(3));

      // espátula sobre a linha, inclinada junto com ela
      var trabalhando = avanco > 0.001 && avanco < 0.999;
      var xm = linhaX(e, 0.5);
      var ang = Math.atan2(INCLINACAO / 100 * w, h) * 180 / Math.PI;
      espatula.style.transform = "translateX(" + xm.toFixed(1) + "px) rotate(" + ang.toFixed(2) + "deg)";
      espatula.style.opacity = trabalhando ? "1" : "0";

      // película solta à frente da espátula + bolhas empurradas
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!trabalhando) return;

      // brilho fresco logo atrás da linha (película recém-assentada)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(linhaX(e, 0) - 90, 0); ctx.lineTo(linhaX(e, 0), 0);
      ctx.lineTo(linhaX(e, 1), h); ctx.lineTo(linhaX(e, 1) - 90, h); ctx.closePath();
      var gb = ctx.createLinearGradient(xm - 90, 0, xm, 0);
      gb.addColorStop(0, "rgba(255,255,255,0)");
      gb.addColorStop(1, "rgba(255,255,255,0.22)");
      ctx.fillStyle = gb; ctx.fill();
      ctx.restore();

      // película ainda solta: um véu leitoso à frente
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(linhaX(e, 0), 0); ctx.lineTo(linhaX(e, 0) + 70, 0);
      ctx.lineTo(linhaX(e, 1) + 70, h); ctx.lineTo(linhaX(e, 1), h); ctx.closePath();
      var gv = ctx.createLinearGradient(xm, 0, xm + 70, 0);
      gv.addColorStop(0, "rgba(236,234,228,0.20)");
      gv.addColorStop(1, "rgba(236,234,228,0)");
      ctx.fillStyle = gv; ctx.fill();
      ctx.restore();

      bolhas.forEach(function (b) {
        if (avanco < b.nasce) return;
        var empurro = (avanco - b.nasce) / (1 - b.nasce); // quanto já foi empurrada
        var x = linhaX(e, b.y) + 10 + b.frente * (1 - empurro * 0.6);
        var limite = w - b.r - 3;
        if (x > limite) x = limite; // acumula na borda...
        var estoura = avanco > 0.94 ? 1 - (avanco - 0.94) / 0.06 : 1; // ...e estoura no fim
        var y = b.y * h + Math.sin(b.fase + avanco * 12) * 2;
        var r = b.r * (0.75 + 0.25 * estoura);
        ctx.globalAlpha = estoura;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283);
        ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, Math.max(r * 0.22, 0.7), 0, 6.283);
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill();
        ctx.globalAlpha = 1;
      });
    }

    function pedir() { if (!agendado) { agendado = true; requestAnimationFrame(desenhar); } }
    medir();
    desenhar();
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", function () { medir(); pedir(); });
  }

  function iniciar() { armarPico(); armarBotao(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
