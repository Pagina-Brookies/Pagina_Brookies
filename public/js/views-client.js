import { get, post, put, del, setSesion, getSesion, esCliente, getCarrito, agregar, cambiar, vaciar, totalCarrito, cantidadTotal, getCaja, setCaja, espacioLibre, TAMANOS_CAJA } from './api.js';
import { h, clp, fecha, toast, alerta, mostrarErrores, campo, skeletons, vacio, ocupado, estadoTag, ESTADOS, modal } from './ui.js';

const aviso = () => h('div', { class: 'aviso', 'aria-live': 'polite' });

/** Foto del producto, o el logo como relleno si todavía no tiene una. */
function foto(p, clase) {
  return p.imagen_url
    ? h('img', { class: clase, src: p.imagen_url, alt: '', loading: 'lazy', decoding: 'async' })
    : h('div', { class: `${clase} sin-foto`, 'aria-hidden': 'true' }, h('img', { src: 'img/logo.svg', alt: '' }));
}

/** Las galletas del menú: las que el administrador dejó a la venta. Las agotadas van al final, marcadas. */
async function galletas() {
  const data = await get('/api/v1/products?category=Galleta&available=false');
  const venta = data.filter((p) => p.disponible);
  return [...venta.filter((p) => p.disponible_efectivo), ...venta.filter((p) => !p.disponible_efectivo)];
}

/** Suma una galleta a la box y avisa; si la caja está llena, lo dice en vez de agregarla. */
function sumar(p) {
  if (agregar(p)) toast(`${p.nombre} en tu box (${cantidadTotal()} de ${getCaja()})`);
  else toast(`Tu box de ${getCaja()} está llena. Sácale una o cámbiala por una más grande.`);
}

// ------------------------------------------------------------------ Portada y carta (RF04)
export function inicio(root, nav, m, query) {
  const carta = h('div', { class: 'carta-grid', 'aria-live': 'polite' }, skeletons(6));
  const muestra = h('div', { class: 'box-muestra', 'aria-hidden': 'true' });
  const despacho = h('div', { class: 'despacho-grid' });

  function tarjeta(p) {
    const agotada = !p.disponible_efectivo;
    return h('li', {}, h('article', { class: `galleta${agotada ? ' agotada' : ''}`, 'aria-labelledby': `g-${p.id_producto}` },
      foto(p, 'galleta-img'),
      h('h3', { id: `g-${p.id_producto}`, class: 'script' }, p.nombre),
      h('p', { class: 'galleta-desc' }, p.descripcion || ''),
      h('div', { class: 'galleta-pie' },
        h('span', { class: 'precio' }, clp(p.precio)),
        agotada ? h('span', { class: 'status bad' }, 'Agotada por hoy')
          : h('button', { type: 'button', class: 'btn oscuro small', onclick: () => sumar(p) }, 'Sumar a mi box'))));
  }

  async function cargar() {
    try {
      const data = await galletas();
      carta.replaceChildren(data.length ? h('ul', { class: 'carta-lista' }, data.map(tarjeta)) : vacio('Pronto vas a ver aquí nuestras galletas.'));
      // la muestra de la box usa las primeras galletas con foto: 4 llenas y 2 por llenar
      const fotos = data.filter((p) => p.imagen_url).slice(0, 4);
      muestra.replaceChildren(...fotos.map((p) => foto(p, 'slot lleno')), ...Array.from({ length: 6 - fotos.length }, () => h('span', { class: 'slot' })));
    } catch (e) { carta.replaceChildren(alerta('error', 'No pudimos cargar la carta.', e.message)); }
  }

  async function cargarDespacho() {
    try {
      const l = await get('/api/v1/local');
      const d = l.despacho;
      const bloque = (t, v) => h('div', { class: 'panel' }, h('h3', {}, t), h('p', {}, v));
      despacho.replaceChildren(
        bloque('Comunas', d.comunas.join(' · ')),
        bloque('Costo de envío', d.costo || 'Te lo confirmamos al recibir tu pedido.'),
        bloque('Horario', d.horario || 'Te avisamos cuando sale tu pedido.'),
        bloque('¿Dudas?', h('span', {}, 'Escríbenos a ', h('a', { href: `https://www.instagram.com/${l.instagram}/`, target: '_blank', rel: 'noopener noreferrer' }, `@${l.instagram}`))));
    } catch (e) { despacho.replaceChildren(alerta('error', 'No pudimos cargar los datos de despacho.', e.message)); }
  }

  root.classList.add('ancho-completo');
  nav.limpiar(() => root.classList.remove('ancho-completo'));
  root.append(
    h('section', { class: 'hero', 'aria-labelledby': 'hero-h' },
      h('p', { class: 'script neon' }, 'Cookies NY horneadas al momento'),
      h('h1', { id: 'hero-h', class: 'hero-titulo' }, 'Chewy', h('span', { class: 'sr-only' }, ' New York')),
      h('img', { class: 'hero-img', src: 'img/hero-nut-york.webp', alt: 'Galleta Nut York con avellanas', width: 600, height: 600 }),
      h('p', { class: 'hero-titulo rojo', 'aria-hidden': 'true' }, 'New York'),
      h('p', { class: 'hero-texto' }, 'Gruesas, blandas al centro y calientitas a tu puerta. Elige tus sabores, arma tu box y te la llevamos.'),
      h('p', { class: 'hero-acciones' }, h('a', { class: 'btn grande', href: '#/box' }, 'Arma tu box'), h('a', { class: 'btn secondary grande', href: '#/?ir=carta' }, 'Ver la carta'))),
    h('section', { id: 'carta', class: 'franja rosada', 'aria-labelledby': 'carta-h' },
      h('div', { class: 'contenido' },
        h('div', { class: 'franja-head' },
          h('div', {}, h('p', { class: 'script' }, 'Signature collection'), h('h2', { id: 'carta-h', class: 'display' }, '¡Qué difícil elegir!')),
          h('p', {}, 'Toca "Sumar a mi box" en las que quieras. Puedes repetir sabores.')),
        carta)),
    h('section', { class: 'franja roja', 'aria-labelledby': 'box-h' },
      h('div', { class: 'contenido box-teaser' },
        h('div', {},
          h('p', { class: 'script' }, '¿Quién dijo que solo una?'),
          h('h2', { id: 'box-h', class: 'display' }, 'Arma tu box'),
          h('p', {}, 'Elige una caja de 4 ó 6 y llénala con los sabores que quieras, repetidos o todos distintos. ¿No la llenaste entera? Igual te la mandamos: pagas solo las galletas que van adentro.'),
          h('a', { class: 'btn oscuro grande', href: '#/box' }, 'Empezar mi box')),
        muestra)),
    h('section', { id: 'despacho', class: 'franja', 'aria-labelledby': 'despacho-h' },
      h('div', { class: 'contenido' },
        h('p', { class: 'script neon' }, 'Calientita a tu puerta'),
        h('h2', { id: 'despacho-h', class: 'display' }, 'Despacho'),
        despacho)));

  cargar();
  cargarDespacho();
  // los links del menú superior (#/?ir=carta) bajan a la sección
  const ir = query.get('ir');
  if (ir) setTimeout(() => document.getElementById(ir)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 0);
}

// ------------------------------------------------------------------ Arma tu box (RF05)
export function box(root, nav, m, query) {
  const lista = h('div', { class: 'box-galletas', 'aria-live': 'polite' }, skeletons(6));
  const slots = h('ul', { class: 'box-slots', 'aria-label': 'Galletas en tu box' });
  const contador = h('span', { class: 'box-contador' });
  const totalEl = h('strong', { class: 'box-total' });
  const detalle = h('span', { class: 'muted small' });
  const av = aviso();
  const seguir = h('button', { type: 'button', class: 'btn grande' }, 'Continuar');
  const tamanos = h('div', { class: 'tamanos', role: 'group', 'aria-label': 'Tamaño de la caja' });
  let productos = [];

  function pintar() {
    const caja = getCaja();
    const n = cantidadTotal();
    tamanos.replaceChildren(...TAMANOS_CAJA.map((t) => h('button', {
      type: 'button', 'aria-pressed': String(caja === t),
      onclick: () => { const q = setCaja(t); if (q) toast(`Sacamos ${q} galleta${q === 1 ? '' : 's'}: no cabían en la caja de ${t}.`); },
    }, `Box de ${t}`)));
    // una casilla por galleta (las líneas se expanden por cantidad) y las vacías al final
    const llenas = getCarrito().flatMap((l) => Array.from({ length: l.cantidad }, () => l));
    slots.className = `box-slots de-${caja}`;
    slots.replaceChildren(...llenas.map((l) => h('li', {}, h('button', { type: 'button', class: 'slot lleno', 'aria-label': `Sacar una ${l.nombre}`, onclick: () => cambiar(l.id, -1) },
      l.imagen_url ? h('img', { src: l.imagen_url, alt: '' }) : h('span', { class: 'slot-nombre' }, l.nombre)))),
    ...Array.from({ length: caja - n }, () => h('li', {}, h('span', { class: 'slot' }))));
    contador.textContent = `${n} / ${caja}`;
    totalEl.textContent = clp(totalCarrito());
    detalle.textContent = n === 1 ? '1 galleta' : `${n} galletas`;
    seguir.disabled = n === 0;
    seguir.textContent = n === 0 ? 'Elige al menos una' : n < caja ? `Continuar con ${n} de ${caja}` : 'Continuar';
    pintarGalletas();
  }

  function pintarGalletas() {
    if (!productos.length) return;
    const lleno = espacioLibre() <= 0;
    lista.replaceChildren(h('ul', { class: 'box-opciones' }, productos.map((p) => {
      const q = (getCarrito().find((l) => l.id === p.id_producto) || {}).cantidad || 0;
      const agotada = !p.disponible_efectivo;
      return h('li', {}, h('button', {
        type: 'button', class: 'opcion', disabled: agotada || lleno,
        'aria-label': agotada ? `${p.nombre}, agotada` : `Sumar ${p.nombre}${q ? `, llevas ${q}` : ''}`,
        onclick: () => sumar(p),
      }, foto(p, 'opcion-img'), h('span', { class: 'script' }, p.nombre), agotada ? h('span', { class: 'opcion-nota' }, 'Agotada') : null,
      q ? h('span', { class: 'opcion-q', 'aria-hidden': 'true' }, `×${q}`) : null));
    })));
  }

  async function cargar() {
    try {
      productos = await galletas();
      if (!productos.length) { lista.replaceChildren(vacio('Todavía no hay galletas a la venta.')); return; }
      pintarGalletas();
    } catch (e) { lista.replaceChildren(alerta('error', 'No pudimos cargar las galletas.', e.message)); }
  }

  seguir.addEventListener('click', () => {
    if (!getSesion()) { sessionStorage.setItem('brookies.vuelta', '#/box?paso=despacho'); location.hash = '#/ingresar'; return; }
    if (!esCliente()) { av.replaceChildren(alerta('info', 'La cuenta de administrador no hace pedidos.', 'Ingrese con una cuenta de cliente.')); return; }
    pasoDespacho(root, nav);
  });

  const onCarrito = () => pintar();
  window.addEventListener('carrito', onCarrito);
  nav.limpiar(() => window.removeEventListener('carrito', onCarrito));

  root.append(h('h1', { class: 'display' }, 'Arma tu box'),
    h('div', { class: 'box-layout' },
      h('section', { class: 'box-caja', 'aria-labelledby': 'tu-box' },
        tamanos,
        h('div', { class: 'box-cabeza' }, h('h2', { id: 'tu-box', class: 'script' }, 'Tu box'), contador),
        slots,
        h('p', { class: 'muted small center' }, 'Toca una galleta de tu box para sacarla.')),
      h('section', { 'aria-labelledby': 'elige-h' }, h('h2', { id: 'elige-h' }, 'Elige tus sabores'), lista)),
    h('div', { class: 'box-barra' }, h('div', {}, detalle, totalEl), av, seguir));
  pintar();
  cargar();
  if (query.get('paso') === 'despacho' && esCliente() && cantidadTotal()) pasoDespacho(root, nav);
}

/** Segundo paso de la box: a dónde la llevamos. Luego se reserva y se paga como siempre. */
async function pasoDespacho(root, nav) {
  root.replaceChildren(h('h1', { class: 'display' }, 'Despacho'), skeletons(1));
  let local;
  let yo = {};
  try {
    [local, yo] = await Promise.all([get('/api/v1/local'), get('/api/v1/users/me').catch(() => ({}))]);
  } catch (e) { root.replaceChildren(h('h1', { class: 'display' }, 'Despacho'), alerta('error', 'No pudimos cargar las comunas de despacho.', e.message)); return; }
  const av = aviso();
  const form = h('form', { class: 'form', novalidate: true },
    campo({ id: 'comuna', name: 'despacho.comuna', label: 'Comuna', options: local.despacho.comunas.map((c) => [c, c]) }),
    campo({ id: 'direccion', name: 'despacho.direccion', label: 'Dirección', required: true, value: yo.direccion || '', autocomplete: 'street-address', maxlength: 200, hint: 'Calle, número y depto si corresponde.' }),
    campo({ id: 'referencia', name: 'despacho.referencia', label: 'Referencia para el repartidor', maxlength: 200, hint: 'Ej: casa con reja verde, timbre no funciona.' }),
    local.despacho.costo ? h('p', { class: 'muted' }, `Costo de envío: ${local.despacho.costo}`) : null, av);
  const pagar = h('button', { type: 'submit', class: 'btn grande' }, 'Ir a pagar');
  form.append(h('p', { class: 'acciones' }, pagar, h('button', { type: 'button', class: 'btn secondary', onclick: () => { history.replaceState(null, '', '#/box'); nav.recargar(); } }, 'Volver a mi box')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const despacho = { comuna: form.comuna.value, direccion: form.direccion.value, referencia: form.referencia.value };
    abrirPago(nav, pagar, av, { caja: getCaja(), despacho }, form);
  });
  const lineas = getCarrito();
  root.replaceChildren(h('h1', { class: 'display' }, '¿Dónde te la llevamos?'),
    h('div', { class: 'layout' }, form,
      h('aside', { class: 'resumen', 'aria-label': 'Tu box' },
        h('h2', {}, `Box de ${getCaja()}`),
        h('ul', { class: 'cart-list' }, lineas.map((l) => h('li', {}, h('span', {}, `${l.cantidad} × ${l.nombre}`), h('span', {}, clp(l.precio * l.cantidad))))),
        h('div', { class: 'total' }, h('span', {}, 'Total galletas'), h('span', {}, clp(totalCarrito()))))));
  form.direccion.focus();
}

/**
 * Reserva el stock del carrito y abre el pago en una ventana emergente sobre la página actual.
 * Cerrar la ventana sin pagar cancela la reserva y libera el stock.
 */
async function abrirPago(nav, btn, av, extra = {}, formDespacho = null) {
  if (!getCarrito().length) return;
  if (!esCliente()) {
    if (getSesion()) { av.replaceChildren(alerta('info', 'La cuenta de administrador no hace pedidos.', 'Ingrese con una cuenta de cliente.')); return; }
    sessionStorage.setItem('brookies.vuelta', '#/box');
    location.hash = '#/ingresar';
    return;
  }
  av.replaceChildren();
  let r;
  try {
    r = await ocupado(btn, 'Reservando…', () => post('/api/v1/orders/reservations', { items: getCarrito().map((l) => ({ producto_id: l.id, cantidad: l.cantidad })), ...extra }));
  } catch (e) {
    if (e.status === 401 || e.status === 403) { location.hash = '#/ingresar'; return; }
    if (formDespacho && e.errors && e.errors.some((x) => x.field && x.field.startsWith('despacho'))) { mostrarErrores(formDespacho, e, av); return; }
    av.replaceChildren(alerta('error', 'No se pudo reservar.', `${e.message}. Ajuste su box e intente de nuevo.`));
    return;
  }

  let pagado = false;
  let t;
  const m = modal('Pago', {
    ancho: 'ancho',
    alCerrar: () => {
      clearInterval(t);
      if (pagado) return;
      del(`/api/v1/orders/reservations/${r.id_reserva}`).catch(() => { /* ya vencida: da lo mismo */ });
      toast('Pago cancelado. Liberamos el stock reservado.');
    },
  });
  nav.limpiar(m.cerrar); // si se cambia de página con la ventana abierta, también se cancela

  const reloj = h('p', { class: 'timer', role: 'timer' });
  const resumen = h('section', { class: 'pago-resumen', 'aria-label': 'Resumen del pedido' },
    h('h3', {}, r.caja ? `Tu box de ${r.caja}` : 'Tu pedido'),
    r.despacho ? h('p', { class: 'muted small' }, `Despacho a ${r.despacho.direccion}, ${r.despacho.comuna}`) : null,
    h('ul', { class: 'cart-list' }, r.items.map((i) => h('li', {}, h('span', {}, `${i.cantidad} × ${i.nombre}`), h('span', {}, clp(i.precio_unitario * i.cantidad))))),
    h('div', { class: 'total' }, h('span', {}, 'Total'), h('span', {}, clp(r.total))),
    reloj, h('p', { class: 'muted small' }, 'Guardamos tu stock mientras pagas. Si cierras esta ventana, la reserva se cancela.'));

  const faf = aviso();
  const form = h('form', { class: 'pago-form', novalidate: true, 'aria-label': 'Datos de la tarjeta' },
    campo({ id: 'numero_tarjeta', label: 'Número de tarjeta', required: true, inputmode: 'numeric', autocomplete: 'cc-number', maxlength: 23,
      hint: 'Pago de prueba: una tarjeta que termina en 0002 se rechaza y cualquier otra se aprueba. El número no se guarda.' }),
    h('div', { class: 'grid2' },
      campo({ id: 'vence', label: 'Vencimiento', required: true, autocomplete: 'cc-exp', inputmode: 'numeric', maxlength: 5, hint: 'MM/AA' }),
      campo({ id: 'cvv', label: 'Código de seguridad', required: true, autocomplete: 'cc-csc', inputmode: 'numeric', maxlength: 4 })), faf);
  // Vencimiento: deja solo dígitos y pone el "/" después del mes (1127 -> 11/27). Con 2 dígitos o menos no
  // agrega la barra, así el usuario puede borrar hacia atrás sin quedar pegado en ella.
  form.vence.addEventListener('input', () => {
    const d = form.vence.value.replace(/\D/g, '').slice(0, 4);
    form.vence.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  });
  const pagar = h('button', { type: 'submit', class: 'btn' }, `Pagar ${clp(r.total)}`);
  form.append(h('div', { class: 'modal-actions' }, h('button', { type: 'button', class: 'btn secondary', onclick: m.cerrar }, 'Cancelar'), pagar));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocupado(pagar, 'Procesando pago…', async () => {
      try {
        const p = await post(`/api/v1/orders/reservations/${r.id_reserva}/pay`, { numero_tarjeta: form.numero_tarjeta.value });
        pagado = true;
        vaciar();
        m.cerrar();
        location.hash = `#/pedido/${p.id_pedido}?nuevo=1`;
      } catch (err) {
        if (err.status === 409) { faf.replaceChildren(alerta('error', 'La reserva ya no está activa.', `${err.message}. Cierre esta ventana y vuelva a intentarlo.`)); return; }
        mostrarErrores(form, err, faf);
      }
    });
  });

  const vence = new Date(r.expira_en).getTime();
  const tick = () => {
    const s = Math.max(0, Math.round((vence - Date.now()) / 1000));
    reloj.textContent = `Tiempo para pagar: ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    if (s === 0) {
      pagar.disabled = true;
      faf.replaceChildren(alerta('error', 'La reserva venció.', 'Se liberó el stock. Cierre esta ventana para reservar de nuevo.'));
      clearInterval(t);
    }
  };
  t = setInterval(tick, 1000);
  tick();
  m.cuerpo.append(h('div', { class: 'pago-grid' }, resumen, form));
  form.numero_tarjeta.focus();
}

// ------------------------------------------------------------------ Pedidos (RF07)
function pasos(estado) {
  const orden = ['recibido', 'en_preparacion', 'listo'];
  const i = orden.indexOf(estado);
  return h('ol', { class: 'steps', 'aria-label': 'Avance del pedido' }, orden.map((e, k) => h('li', { class: k < i || (k === i && e === 'listo') ? 'done' : k === i ? 'current' : '', 'aria-current': k === i ? 'step' : false },
    ESTADOS[e][0], h('span', { class: 'st' }, k < i || (k === i && e === 'listo') ? 'Completado' : k === i ? 'Ahora' : 'Pendiente'))));
}

export async function pedido(root, nav, id, query) {
  root.append(h('h1', {}, `Pedido N° ${id}`), skeletons(1));
  const cuerpo = h('div', { 'aria-live': 'polite' });
  async function cargar(primera) {
    try {
      const p = await get(`/api/v1/orders/${id}`);
      cuerpo.replaceChildren(
        query.get('nuevo') ? alerta('success', 'Pago aprobado.', 'Recibimos tu box y la empezamos a hornear. Te avisamos cuando salga.') : '', // replaceChildren escribiría "null" como texto
        pasos(p.estado),
        // productos a un lado; estado, total y pago al otro
        h('div', { class: 'layout' },
          h('div', { class: 'table-wrap' }, h('table', {}, h('caption', {}, 'Detalle'),
            h('thead', {}, h('tr', {}, ['Producto', 'Cantidad', 'Precio', 'Subtotal'].map((t, k) => h('th', { scope: 'col', class: k ? 'num' : '' }, t)))),
            h('tbody', {}, p.items.map((i) => h('tr', {}, h('td', {}, i.nombre), h('td', { class: 'num' }, i.cantidad), h('td', { class: 'num' }, clp(i.precio_unitario)), h('td', { class: 'num' }, clp(i.subtotal))))))),
          h('div', { class: 'resumen' },
            h('p', {}, 'Estado: ', estadoTag(p.estado), '  ', h('span', { class: 'muted' }, fecha(p.fecha))),
            h('div', { class: 'total' }, h('span', {}, 'Total'), h('span', {}, clp(p.total))),
            p.caja ? h('p', {}, `Box de ${p.caja}`) : null,
            p.despacho ? h('p', {}, 'Despacho a ', h('strong', {}, `${p.despacho.direccion}, ${p.despacho.comuna}`), p.despacho.referencia ? ` (${p.despacho.referencia})` : '') : null,
            p.pago ? h('p', { class: 'muted' }, `Pago ${p.pago.estado_pago} con ${p.pago.metodo_pago}.`) : null,
            h('p', {}, h('a', { class: 'btn secondary', href: '#/pedidos' }, 'Ver mis pedidos')))));
      return p.estado;
    } catch (e) {
      cuerpo.replaceChildren(alerta('error', 'No pudimos cargar el pedido.', e.message));
      return 'listo';
    }
  }
  root.replaceChildren(h('h1', {}, `Pedido N° ${id}`), cuerpo);
  const estado = await cargar(true);
  if (estado !== 'listo') {
    const t = setInterval(async () => { if ((await cargar()) === 'listo') clearInterval(t); }, 10000); // se actualiza solo
    nav.limpiar(() => clearInterval(t));
  }
}

export async function pedidos(root) {
  root.append(h('h1', {}, 'Mis pedidos'), skeletons(3));
  try {
    const data = await get('/api/v1/orders/mine');
    root.replaceChildren(h('h1', {}, 'Mis pedidos'), data.length ? h('div', { class: 'table-wrap' }, h('table', {}, h('caption', {}, 'Historial de pedidos'),
      h('thead', {}, h('tr', {}, ['N°', 'Fecha', 'Productos', 'Total', 'Estado', ''].map((t, k) => h('th', { scope: 'col', class: k === 3 ? 'num' : '' }, t)))),
      h('tbody', {}, data.map((p) => h('tr', {}, h('td', {}, p.id_pedido), h('td', { class: 'nowrap' }, fecha(p.fecha)),
        h('td', { class: 'col-productos' }, p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')), h('td', { class: 'num' }, clp(p.total)), h('td', {}, estadoTag(p.estado)),
        h('td', {}, h('a', { href: `#/pedido/${p.id_pedido}`, 'aria-label': `Ver pedido ${p.id_pedido}` }, 'Ver'))))))) : vacio('Todavía no has hecho pedidos.'));
  } catch (e) { root.append(alerta('error', 'No pudimos cargar tus pedidos.', e.message)); }
}

// ------------------------------------------------------------------ Cuenta (RF01, RF02, RF03)
const REGLAS = [['8 caracteres como mínimo', (v) => v.length >= 8], ['Al menos un número', (v) => /\d/.test(v)]];

function reglasPassword(input) {
  const ul = h('ul', { class: 'rules', id: 'pw-reglas' }, REGLAS.map(([t]) => h('li', {}, t)));
  const act = () => [...ul.children].forEach((li, i) => {
    const ok = REGLAS[i][1](input.value);
    li.className = ok ? 'ok' : '';
    li.textContent = `${ok ? '✓ ' : ''}${REGLAS[i][0]}${ok ? ' (cumple)' : ''}`;
  });
  input.addEventListener('input', act);
  return ul;
}

function entrar(data, nav) {
  setSesion(data);
  const vuelta = sessionStorage.getItem('brookies.vuelta');
  sessionStorage.removeItem('brookies.vuelta');
  location.hash = vuelta || (data.usuario.rol === 'administrador' ? '#/admin/pedidos' : '#/');
}

export function ingresar(root, nav) {
  const av = aviso();
  const form = h('form', { class: 'form', novalidate: true },
    campo({ id: 'correo', label: 'Correo', type: 'email', required: true, autocomplete: 'username' }),
    campo({ id: 'contrasena', label: 'Contraseña', type: 'password', required: true, autocomplete: 'current-password' }), av);
  const btn = h('button', { type: 'submit', class: 'btn' }, 'Ingresar');
  form.append(h('p', {}, btn), h('p', {}, h('a', { href: '#/recuperar' }, '¿Olvidaste tu contraseña?')),
    h('p', { class: 'muted' }, '¿No tienes cuenta? ', h('a', { href: '#/registro' }, 'Crear una cuenta')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocupado(btn, 'Ingresando…', async () => {
      try { entrar(await post('/api/v1/auth/login', { correo: form.correo.value, contrasena: form.contrasena.value }), nav); } catch (err) { mostrarErrores(form, err, av); }
    });
  });
  root.append(h('div', { class: 'auth' }, h('h1', {}, 'Ingresar'), form));
}

/** Pide el link para crear una contraseña nueva. El mensaje es el mismo exista o no la cuenta. */
export function recuperar(root) {
  const av = aviso();
  const form = h('form', { class: 'form', novalidate: true },
    h('p', {}, 'Escribe el correo de tu cuenta y te enviaremos un link para crear una contraseña nueva.'),
    campo({ id: 'correo', label: 'Correo', type: 'email', required: true, autocomplete: 'email' }), av);
  const btn = h('button', { type: 'submit', class: 'btn' }, 'Enviar link');
  form.append(h('p', {}, btn), h('p', { class: 'muted' }, h('a', { href: '#/ingresar' }, 'Volver a ingresar')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocupado(btn, 'Enviando…', async () => {
      try {
        await post('/api/v1/auth/forgot-password', { correo: form.correo.value });
        av.replaceChildren(alerta('success', 'Revisa tu correo.', 'Si el correo tiene una cuenta, te enviamos un link que vale por 30 minutos. Revisa también la carpeta de spam.'));
      } catch (err) { mostrarErrores(form, err, av); }
    });
  });
  root.append(h('div', { class: 'auth' }, h('h1', {}, 'Recuperar contraseña'), form));
}

/** Crea la contraseña nueva con el token que llega en el link del correo. */
export function restablecer(root, nav, m, query) {
  const token = query.get('token') || '';
  const av = aviso();
  const pw = campo({ id: 'contrasena', label: 'Contraseña nueva', type: 'password', required: true, autocomplete: 'new-password', hint: 'Debe cumplir estas reglas:' });
  const form = h('form', { class: 'form', novalidate: true }, pw, av);
  pw.append(reglasPassword(pw.querySelector('input')));
  pw.querySelector('input').setAttribute('aria-describedby', 'contrasena-hint pw-reglas');
  const btn = h('button', { type: 'submit', class: 'btn' }, 'Guardar contraseña');
  form.append(h('p', {}, btn));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocupado(btn, 'Guardando…', async () => {
      try {
        await post('/api/v1/auth/reset-password', { token, contrasena: form.contrasena.value });
        form.replaceChildren(alerta('success', 'Contraseña actualizada.', 'Ya puedes ingresar con tu contraseña nueva.'), h('p', {}, h('a', { class: 'btn', href: '#/ingresar' }, 'Ingresar')));
      } catch (err) { mostrarErrores(form, err, av); }
    });
  });
  root.append(h('div', { class: 'auth' }, h('h1', {}, 'Crear contraseña nueva'),
    token ? form : alerta('error', 'El link no es válido.', 'Pide uno nuevo desde "¿Olvidaste tu contraseña?".')));
}

export function registro(root, nav) {
  const av = aviso();
  const pw = campo({ id: 'contrasena', label: 'Contraseña', type: 'password', required: true, autocomplete: 'new-password', hint: 'Debe cumplir estas reglas:' });
  const form = h('form', { class: 'form', novalidate: true },
    campo({ id: 'nombre', label: 'Nombre completo', required: true, autocomplete: 'name', maxlength: 100 }),
    campo({ id: 'correo', label: 'Correo', type: 'email', required: true, autocomplete: 'email', hint: 'Lo usarás para ingresar.' }), pw,
    campo({ id: 'telefono', label: 'Teléfono', type: 'tel', autocomplete: 'tel', maxlength: 20 }),
    campo({ id: 'direccion', label: 'Dirección', autocomplete: 'street-address', maxlength: 200 }), av);
  pw.append(reglasPassword(pw.querySelector('input')));
  pw.querySelector('input').setAttribute('aria-describedby', 'contrasena-hint pw-reglas');
  const btn = h('button', { type: 'submit', class: 'btn' }, 'Crear cuenta');
  form.append(h('p', {}, btn), h('p', { class: 'muted' }, '¿Ya tienes cuenta? ', h('a', { href: '#/ingresar' }, 'Ingresar')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ocupado(btn, 'Creando cuenta…', async () => {
      try {
        entrar(await post('/api/v1/auth/register', Object.fromEntries(['nombre', 'correo', 'contrasena', 'telefono', 'direccion'].map((k) => [k, form[k].value]))), nav);
      } catch (err) { mostrarErrores(form, err, av); }
    });
  });
  root.append(h('div', { class: 'auth' }, h('h1', {}, 'Crear cuenta'), form));
}

export async function perfil(root) {
  root.append(h('h1', {}, 'Mi perfil'), skeletons(1));
  try {
    const u = await get('/api/v1/users/me');
    const av = aviso();
    const form = h('form', { class: 'form', novalidate: true },
      campo({ id: 'nombre', label: 'Nombre completo', required: true, value: u.nombre, maxlength: 100 }),
      h('div', { class: 'field' }, h('p', { class: 'small muted' }, `Correo: ${u.correo}. No se puede cambiar.`)),
      campo({ id: 'telefono', label: 'Teléfono', type: 'tel', value: u.telefono || '', maxlength: 20 }),
      campo({ id: 'direccion', label: 'Dirección', value: u.direccion || '', maxlength: 200 }), av);
    const btn = h('button', { type: 'submit', class: 'btn' }, 'Guardar cambios');
    form.append(h('p', {}, btn));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      ocupado(btn, 'Guardando…', async () => {
        try {
          const nuevo = await put('/api/v1/users/me', { nombre: form.nombre.value, telefono: form.telefono.value, direccion: form.direccion.value });
          setSesion({ ...getSesion(), usuario: nuevo });
          av.replaceChildren(alerta('success', 'Cambios guardados.', ''));
        } catch (err) { mostrarErrores(form, err, av); }
      });
    });
    root.replaceChildren(h('h1', {}, 'Mi perfil'), u.rol === 'cliente' ? form : alerta('info', 'La cuenta de administrador no tiene datos de perfil editables.', ''));
  } catch (e) { root.append(alerta('error', 'No pudimos cargar tu perfil.', e.message)); }
}
