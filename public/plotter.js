/* ON Envelopamento — plotagem e vinil.
   1) Mostruário: a fita de amostras desliza de lado com a rolagem e o reflexo corre sobre a película.
   2) Plotter: a lâmina recorta "Plotagem" no vinil amarelo; depois o excesso descasca e só as letras ficam.
   3) Como funciona: cada passo acende quando passa pelo meio da tela.
   Tudo é função da posição de rolagem (rolar para cima desfaz). */
(function () {
  "use strict";
  var reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var limitar = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var suave = function (a, b, x) { var t = limitar((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  var fita, amostras, plot, corte, sobra, carro, cabeca, passos, listaPassos;
  // último valor aplicado de cada cena: se a rolagem não mudou nada, não toca no DOM
  var qAnt = -1, pAnt = -1, trilhaAnt = "";

  function mostruario() {
    if (!fita) return;
    var r = fita.parentElement.getBoundingClientRect();
    var q = limitar((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
    if (q === qAnt) return;
    qAnt = q;
    var alcance = Math.max(fita.scrollWidth - innerWidth, 0);
    fita.style.transform = "translate3d(" + (-alcance * q).toFixed(1) + "px,0,0)";
    amostras.forEach(function (a, i) {
      a.style.setProperty("--reflexo", (140 - q * 220 + i * 6).toFixed(1) + "%");
    });
  }

  function plotter() {
    if (!plot) return;
    var r = plot.getBoundingClientRect();
    var percurso = plot.offsetHeight - innerHeight;
    if (percurso <= 0) return;
    var p = limitar(-r.top / percurso, 0, 1);
    if (p === pAnt) return;
    pAnt = p;

    // fase 1 — corte: a cabeça percorre a palavra subindo e descendo pelo contorno
    var c = suave(0.06, 0.6, p);
    var x = 40 + c * 920;
    corte.setAttribute("width", (x).toFixed(1));
    var ponta = 146 + 92 * Math.sin(c * Math.PI * 34);
    cabeca.setAttribute("transform", "translate(" + x.toFixed(1) + " " + (ponta - 74).toFixed(1) + ")");
    carro.style.opacity = String(1 - suave(0.6, 0.68, p));

    // fase 2 — descasque: o excesso de vinil sai pelo canto superior direito
    var d = suave(0.66, 0.92, p);
    sobra.style.transform = "translate(" + (d * 90).toFixed(1) + "px," + (-d * 300).toFixed(1) + "px) rotate(" + (-d * 16).toFixed(2) + "deg) scale(1," + (1 - d * 0.35).toFixed(3) + ")";
    sobra.style.opacity = String(1 - suave(0.7, 0.95, p));

    var fase = p < 0.63 ? 1 : p < 0.93 ? 2 : 3;
    if (plot.getAttribute("data-fase") !== String(fase)) plot.setAttribute("data-fase", String(fase));
  }

  function comoFunciona() {
    if (!listaPassos) return;
    var linha = innerHeight * 0.62;
    passos.forEach(function (li) {
      li.classList.toggle("aceso", li.getBoundingClientRect().top < linha);
    });
    var r = listaPassos.getBoundingClientRect();
    var t = limitar((linha - r.top) / r.height, 0, 1).toFixed(3);
    if (t !== trilhaAnt) { trilhaAnt = t; listaPassos.style.setProperty("--trilha", t); }
  }

  var agendado = false;
  function quadro() { agendado = false; mostruario(); plotter(); comoFunciona(); }
  function pedir() { if (!agendado) { agendado = true; requestAnimationFrame(quadro); } }

  function iniciar() {
    fita = document.querySelector(".amostras");
    amostras = fita ? Array.prototype.slice.call(fita.children) : [];
    plot = document.getElementById("plotagem");
    if (plot) {
      corte = document.getElementById("corte-rect");
      sobra = plot.querySelector(".sobra");
      carro = plot.querySelector(".carro");
      cabeca = plot.querySelector(".cabeca");
    }
    listaPassos = document.querySelector("#como .passos");
    passos = listaPassos ? Array.prototype.slice.call(listaPassos.children) : [];

    if (reduzido) {
      // estado final, parado: letras recortadas, sem excesso, todos os passos visíveis
      if (corte) corte.setAttribute("width", "1000");
      passos.forEach(function (li) { li.classList.add("aceso"); });
      return;
    }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", function () { qAnt = pAnt = -1; pedir(); });
    quadro();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
