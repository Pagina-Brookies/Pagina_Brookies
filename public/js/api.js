// Cliente de la API: guarda la sesión, agrega el token y entrega errores con la misma forma.

const KEY = 'brookies.sesion';
let sesion = null;

try { sesion = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { sesion = null; }

export const getSesion = () => sesion;
export const esAdmin = () => Boolean(sesion && sesion.usuario.rol === 'administrador');
export const esCliente = () => Boolean(sesion && sesion.usuario.rol === 'cliente');

export function setSesion(s) {
  sesion = s;
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY);
  } catch (e) { /* sin almacenamiento: la sesión vive solo en memoria */ }
}

export class ApiError extends Error {
  constructor(status, errors) {
    super(errors.map((e) => e.message).join('. '));
    this.status = status;
    this.errors = errors;
  }
}

export async function api(method, url, body) {
  const headers = { Accept: 'application/json' };
  const binario = body instanceof Blob; // imágenes: viajan tal cual, con su tipo
  if (body !== undefined) headers['Content-Type'] = binario ? body.type : 'application/json';
  if (sesion) headers.Authorization = `Bearer ${sesion.token}`;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined || binario ? body : JSON.stringify(body) });
  } catch (e) {
    throw new ApiError(0, [{ message: 'No hay conexión con el servidor. Revise su internet e intente de nuevo.' }]);
  }
  let json = null;
  try { json = await res.json(); } catch (e) { /* respuesta sin cuerpo */ }
  if (res.status === 401 && sesion && url !== '/api/v1/auth/login') {
    setSesion(null); // el token venció: se pide ingresar de nuevo
    window.dispatchEvent(new Event('sesion-vencida'));
  }
  if (!res.ok) {
    const errors = json && Array.isArray(json.errors) && json.errors.length
      ? json.errors.map((e) => (typeof e === 'string' ? { message: e } : e))
      : [{ message: res.status === 429 ? 'Demasiados intentos. Espere unos minutos.' : res.status === 413 ? 'El archivo es demasiado grande.' : 'Ocurrió un error inesperado. Intente de nuevo.' }];
    throw new ApiError(res.status, errors);
  }
  return json.data;
}

export const get = (u) => api('GET', u);
export const post = (u, b) => api('POST', u, b === undefined ? {} : b);
export const put = (u, b) => api('PUT', u, b);
export const patch = (u, b) => api('PATCH', u, b);
export const del = (u) => api('DELETE', u);

// ---- Box (vive en el navegador hasta que se reserva) ----
// Es el mismo carrito de antes, con un tamaño de caja (4 ó 6) que pone el tope de galletas.
// La caja puede ir incompleta: se cobran solo las galletas que lleva.
const CK = 'brookies.carrito';
const CAJA_K = 'brookies.caja';
export const TAMANOS_CAJA = [4, 6];
let carrito = [];
let caja = 6;
try { carrito = JSON.parse(localStorage.getItem(CK)) || []; } catch (e) { carrito = []; }
try { caja = TAMANOS_CAJA.includes(Number(localStorage.getItem(CAJA_K))) ? Number(localStorage.getItem(CAJA_K)) : 6; } catch (e) { caja = 6; }
const guardar = () => {
  try { localStorage.setItem(CK, JSON.stringify(carrito)); localStorage.setItem(CAJA_K, String(caja)); } catch (e) { /* ignorar */ }
  window.dispatchEvent(new Event('carrito'));
};

export const getCarrito = () => carrito;
export const getCaja = () => caja;
export const cantidadTotal = () => carrito.reduce((s, l) => s + l.cantidad, 0);
export const totalCarrito = () => carrito.reduce((s, l) => s + l.precio * l.cantidad, 0);
export const espacioLibre = () => caja - cantidadTotal();

/** Suma una galleta a la box. Devuelve false si la caja ya está llena. */
export function agregar(p, n = 1) {
  if (espacioLibre() < n) return false;
  const l = carrito.find((x) => x.id === p.id_producto);
  if (l) l.cantidad += n;
  else carrito.push({ id: p.id_producto, nombre: p.nombre, precio: p.precio, imagen_url: p.imagen_url || null, cantidad: n });
  guardar();
  return true;
}
export function cambiar(id, n) {
  const l = carrito.find((x) => x.id === id);
  if (!l) return;
  if (n > 0 && espacioLibre() < n) return;
  l.cantidad += n;
  if (l.cantidad < 1) carrito = carrito.filter((x) => x.id !== id);
  guardar();
}
export function quitar(id) { carrito = carrito.filter((x) => x.id !== id); guardar(); }
export function vaciar() { carrito = []; guardar(); }

/** Cambia el tamaño de la caja. Si se achica y sobran galletas, se sacan las últimas que se agregaron. */
export function setCaja(n) {
  if (!TAMANOS_CAJA.includes(n)) return 0;
  caja = n;
  let sobran = Math.max(0, cantidadTotal() - caja);
  const quitadas = sobran;
  for (let i = carrito.length - 1; i >= 0 && sobran > 0; i--) {
    const saca = Math.min(sobran, carrito[i].cantidad);
    carrito[i].cantidad -= saca;
    sobran -= saca;
  }
  carrito = carrito.filter((l) => l.cantidad > 0);
  guardar();
  return quitadas;
}
