// Pestañas: una parte a la vez
const botones = document.querySelectorAll('#pestanas button');
botones.forEach((boton) => boton.addEventListener('click', () => {
  document.querySelectorAll('main section').forEach((s) => { s.hidden = s.id !== 's-' + boton.dataset.ir; });
  botones.forEach((b) => b.classList.toggle('activa', b === boton));
}));

// Fuegos artificiales al abrir; un toque los cierra
function fuegos() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = document.createElement('canvas');
  lienzo.id = 'fuegos';
  document.body.append(lienzo);
  const ctx = lienzo.getContext('2d');
  lienzo.width = innerWidth;
  lienzo.height = innerHeight;
  requestAnimationFrame(() => { lienzo.style.opacity = 1; });

  const colores = ['#ffd23f', '#ff9f1c', '#3ddc84', '#8fd3f4', '#ff4d6d', '#ffffff'];
  let chispas = [];
  const inicio = performance.now();

  function estallar(x, y, corazon) {
    const color = colores[Math.floor(Math.random() * colores.length)];
    for (let i = 0; i < 70; i++) {
      let vx, vy;
      if (corazon) {
        const a = (i / 70) * Math.PI * 2;
        vx = 0.2 * 16 * Math.sin(a) ** 3;
        vy = -0.2 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      } else {
        const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4;
        vx = Math.cos(a) * v;
        vy = Math.sin(a) * v;
      }
      chispas.push({ x, y, vx, vy, vida: 1, color: corazon ? '#ff4d6d' : color });
    }
  }
  [[.3, .3], [.7, .25], [.5, .4], [.2, .5], [.8, .45]].forEach(([fx, fy], i) =>
    setTimeout(() => estallar(innerWidth * fx, innerHeight * fy, false), 300 + i * 650));
  setTimeout(() => estallar(innerWidth / 2, innerHeight * 0.38, true), 3800);

  let terminado = false;
  function terminar() {
    if (terminado) return;
    terminado = true;
    lienzo.style.opacity = 0;
    setTimeout(() => lienzo.remove(), 800);
  }
  lienzo.addEventListener('click', terminar);

  (function cuadro(ahora) {
    if (terminado) return;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    chispas = chispas.filter((c) => c.vida > 0);
    chispas.forEach((c) => {
      c.x += c.vx; c.y += c.vy; c.vx *= 0.985; c.vy = c.vy * 0.985 + 0.04; c.vida -= 0.011;
      ctx.globalAlpha = Math.max(c.vida, 0);
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (ahora - inicio > 5500 && chispas.length === 0) return terminar();
    requestAnimationFrame(cuadro);
  })(inicio);
  setTimeout(terminar, 9000);
}

// Se lanzan una sola vez, cuando la app aparece tras iniciar sesión
let yaHuboFuegos = false;
new MutationObserver(() => {
  if (!$('app').hidden && !yaHuboFuegos) { yaHuboFuegos = true; fuegos(); }
}).observe($('app'), { attributes: true, attributeFilter: ['hidden'] });
