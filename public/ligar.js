/* ON Envelopamento — abertura "OFF → ON".
   A página abre apagada: a marca diz OFF, uma lâmpada apagada pende no centro e uma seta
   aponta para o OFF. Ao clicar (na marca ou na lâmpada) a lâmpada pisca, acende, a marca
   vira ON e o site inteiro "liga" nas cores. Sem JS a classe nunca é aplicada: o site abre ligado. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  if (!raiz.classList.contains("desligado")) return;
  var reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function iniciar() {
    var marca = document.querySelector(".nav-marca");
    var nome = document.querySelector(".nav-nome");
    var apagao = document.getElementById("apagao");
    var lampada = apagao.querySelector(".lampada");
    var dica = apagao.querySelector(".apagao-dica");
    var seta = apagao.querySelector(".apagao-seta");
    var linha = seta.querySelector(".seta-linha");
    var ponta = seta.querySelector(".seta-ponta");
    var rotuloOriginal = marca.getAttribute("aria-label");

    nome.textContent = "OFF";
    marca.setAttribute("aria-label", "Ligar o site");

    // seta desenhada da dica até o OFF, recalculada se a tela mudar
    function desenharSeta() {
      var w = innerWidth, h = innerHeight;
      seta.setAttribute("viewBox", "0 0 " + w + " " + h);
      var b = nome.getBoundingClientRect();
      var d = dica.getBoundingClientRect();
      var tx = b.left + b.width * 0.55, ty = b.bottom + 14;
      var sx = d.left + Math.min(d.width * 0.35, 60), sy = d.top - 12;
      var c1x = sx - 10, c1y = sy - (sy - ty) * 0.55;
      var c2x = tx + Math.max((sx - tx) * 0.9, 60), c2y = ty + 70;
      linha.setAttribute("d", "M" + sx + " " + sy + " C" + c1x + " " + c1y + " " + c2x + " " + c2y + " " + tx + " " + ty);
      var ang = Math.atan2(ty - c2y, tx - c2x), L = 16;
      var a1 = ang + Math.PI * 0.82, a2 = ang - Math.PI * 0.82;
      ponta.setAttribute("d", "M" + (tx + Math.cos(a1) * L) + " " + (ty + Math.sin(a1) * L) + " L" + tx + " " + ty + " L" + (tx + Math.cos(a2) * L) + " " + (ty + Math.sin(a2) * L));
      var comp = linha.getTotalLength();
      linha.style.setProperty("--comp", comp.toFixed(0));
      linha.style.strokeDasharray = comp.toFixed(0);
    }
    desenharSeta();
    addEventListener("resize", desenharSeta);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenharSeta);

    var ligado = false;
    function ligar(ev) {
      if (ev) ev.preventDefault();
      if (ligado) return;
      ligado = true;
      try { localStorage.setItem("on-ligado", "1"); } catch (e) {} // lembra: na próxima visita já abre ligado
      raiz.classList.add("ligando");          // lâmpada pisca e acende
      nome.textContent = "ON";
      var espera = reduzido ? 0 : 750;
      setTimeout(function () {
        // reapresenta o título: as palavras se montam de novo, agora com luz
        var titulos = document.querySelectorAll(".hero [data-fx]");
        titulos.forEach(function (el) { el.classList.remove("fx-em-cena"); });
        void document.body.offsetHeight;
        raiz.classList.remove("desligado");   // o apagão some, cores voltam
        scrollTo(0, 0);
        marca.setAttribute("aria-label", rotuloOriginal);
        requestAnimationFrame(function () {
          titulos.forEach(function (el) { el.classList.add("fx-em-cena"); });
        });
        setTimeout(function () {
          raiz.classList.remove("ligando");
          apagao.remove();
          removeEventListener("resize", desenharSeta);
          marca.removeEventListener("click", ligar);
        }, reduzido ? 0 : 1200);
      }, espera);
    }
    marca.addEventListener("click", ligar);
    lampada.addEventListener("click", ligar);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
