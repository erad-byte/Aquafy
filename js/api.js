/* =====================================================================
   api.js - Capa de acceso a datos de Aquafy

   Todas las páginas piden datos con peticion(metodo, ruta, cuerpo).
   - Con CONFIG_API.usarSimulada = true  -> responde un "servidor falso"
     guardado en localStorage (sirve para desarrollar sin backend).
   - Con CONFIG_API.usarSimulada = false -> hace fetch() a la API real.

   Backend real: carpeta /backend (Express). Respuestas al estilo de clase:
     listas / altas / cambios -> { "mensaje": "...", "datos": ... }
     errores                  -> { "mensaje": "...", "campo": "usuario" (opcional) }

     GET    /api/favoritos       200  lista de canciones favoritas
     POST   /api/favoritos       201  agrega { id }  | 400 | 404 | 409
     DELETE /api/favoritos/:id   200  | 404
     GET    /api/canciones       200  | GET /api/canciones/:id  200 | 404
     POST   /api/canciones       201  | 400
     PUT    /api/canciones/:id   200  | 400 | 404
     DELETE /api/canciones/:id   200  | 404
     GET    /api/perfil          200
     PUT    /api/perfil          200  | 400 | 409
   ===================================================================== */
'use strict';

const CONFIG_API = {
    usarSimulada: false,  // false = servidor real (backend) | true = datos simulados en el navegador
    base: '/api',
    latenciaMs: 400,      // retraso artificial del modo simulado
};

class ErrorApi extends Error {
    constructor(estado, mensaje, campo = null) {
        super(mensaje);
        this.name = 'ErrorApi';
        this.estado = estado;
        this.campo = campo;
    }
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function mensajePorEstado(estado) {
    if (estado === 400) return 'Los datos enviados no son válidos.';
    if (estado === 404) return 'No encontramos lo que buscabas.';
    if (estado === 409) return 'Ya existe un registro con esos datos.';
    if (estado >= 500) return 'El servidor tuvo un problema. Inténtalo más tarde.';
    return 'Ocurrió un error inesperado.';
}

async function peticion(metodo, ruta, cuerpo = null) {
    return CONFIG_API.usarSimulada
        ? peticionSimulada(metodo, ruta, cuerpo)
        : peticionReal(metodo, ruta, cuerpo);
}

/* ------------------------- API real (fetch) ------------------------- */

async function peticionReal(metodo, ruta, cuerpo) {
    const opciones = { method: metodo, headers: { Accept: 'application/json' } };

    if (cuerpo !== null) {
        opciones.headers['Content-Type'] = 'application/json';
        opciones.body = JSON.stringify(cuerpo);
    }

    let respuesta;
    try {
        respuesta = await fetch(CONFIG_API.base + ruta, opciones);
    } catch {
        throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa tu conexión.');
    }

    if (respuesta.status === 204) return null;

    let datos = null;
    try {
        datos = await respuesta.json();
    } catch {
        datos = null;
    }

    if (!respuesta.ok) {
        throw new ErrorApi(
            respuesta.status,
            (datos && datos.mensaje) || mensajePorEstado(respuesta.status),
            datos && datos.campo ? datos.campo : null
        );
    }

    // El backend responde { mensaje, datos }; las páginas solo necesitan "datos"
    if (datos && typeof datos === 'object' && 'datos' in datos) return datos.datos;
    // Respuestas sin "datos" (por ejemplo, un DELETE que solo trae "mensaje")
    if (datos && Object.keys(datos).length === 1 && 'mensaje' in datos) return null;
    return datos;
}

/* ------------------- API simulada (localStorage) -------------------- */

const CLAVE_BD = 'aquafy_bd';
const USUARIOS_RESERVADOS = ['admin', 'aquafy', 'root'];
const CORREOS_REGISTRADOS = ['admin@aquafy.com'];
const GENEROS_VALIDOS = ['', 'Pop', 'Rock', 'Electrónica', 'Reguetón', 'Indie', 'Otro'];

function crearBDInicial() {
    const ahora = Date.now();
    return {
        favoritos: [
            { id: 1, titulo: 'Olas de medianoche', artista: 'Marea Azul', album: 'Rumbo al mar',
              duracion: 222, portada: 'portada2', simbolo: '♫', agregadaEn: ahora - 1000 * 60 },
            { id: 2, titulo: 'Corriente', artista: 'Luna Líquida', album: 'Aguas claras',
              duracion: 245, portada: 'portada4', simbolo: '♪', agregadaEn: ahora - 1000 * 60 * 2 },
            { id: 3, titulo: 'Atardecer en la bahía', artista: 'Costa Norte', album: 'Horizontes',
              duracion: 178, portada: 'portada5', simbolo: '♬', agregadaEn: ahora - 1000 * 60 * 3 },
            { id: 4, titulo: 'Eco de cristal', artista: 'Marea Azul', album: 'Rumbo al mar',
              duracion: 201, portada: 'portada8', simbolo: '♫', agregadaEn: ahora - 1000 * 60 * 4 },
            { id: 5, titulo: 'Marejada', artista: 'Delta 9', album: 'Mareas vivas',
              duracion: 310, portada: 'portada7', simbolo: '♪', agregadaEn: ahora - 1000 * 60 * 5 },
        ],
        perfil: {
            nombre: 'Usuario',
            usuario: 'usuario123',
            correo: 'usuario@correo.com',
            genero: '',
            bio: '',
            foto: '',
        },
    };
}

function leerBD() {
    try {
        const guardada = localStorage.getItem(CLAVE_BD);
        if (guardada) return JSON.parse(guardada);
    } catch {
        // si el dato está corrupto, se reinicia abajo
    }
    const inicial = crearBDInicial();
    guardarBD(inicial);
    return inicial;
}

function guardarBD(bd) {
    try {
        localStorage.setItem(CLAVE_BD, JSON.stringify(bd));
    } catch {
        throw new ErrorApi(507, 'No hay espacio para guardar tus datos en este navegador.');
    }
}

async function peticionSimulada(metodo, ruta, cuerpo) {
    await esperar(CONFIG_API.latenciaMs);

    const bd = leerBD();
    const [recurso, id] = ruta.split('/').filter(Boolean);

    if (recurso === 'favoritos') {
        if (metodo === 'GET' && !id) return bd.favoritos;

        if (metodo === 'POST' && !id) {
            if (!cuerpo || !String(cuerpo.titulo || '').trim() || !String(cuerpo.artista || '').trim()) {
                throw new ErrorApi(400, 'La canción necesita título y artista.');
            }
            const nuevoId = cuerpo.id ?? Math.max(0, ...bd.favoritos.map((c) => c.id)) + 1;
            if (bd.favoritos.some((c) => c.id === nuevoId)) {
                throw new ErrorApi(409, 'Esa canción ya está en tus favoritas.');
            }
            const cancion = { ...cuerpo, id: nuevoId, agregadaEn: cuerpo.agregadaEn ?? Date.now() };
            bd.favoritos.push(cancion);
            guardarBD(bd);
            return cancion;
        }

        if (metodo === 'DELETE' && id) {
            const posicion = bd.favoritos.findIndex((c) => c.id === Number(id));
            if (posicion === -1) throw new ErrorApi(404, 'Esa canción ya no está en tus favoritas.');
            bd.favoritos.splice(posicion, 1);
            guardarBD(bd);
            return null;
        }
    }

    if (recurso === 'perfil') {
        if (metodo === 'GET') return bd.perfil;

        if (metodo === 'PUT') {
            const datos = cuerpo || {};
            const nombre = String(datos.nombre || '').trim();
            const usuario = String(datos.usuario || '').trim();
            const correo = String(datos.correo || '').trim().toLowerCase();

            if (nombre.length < 3) throw new ErrorApi(400, 'El nombre debe tener al menos 3 caracteres.', 'nombre');
            if (!/^[A-Za-z0-9_]{3,20}$/.test(usuario)) throw new ErrorApi(400, 'El nombre de usuario no es válido.', 'usuario');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) throw new ErrorApi(400, 'El correo no es válido.', 'correo');
            if (!GENEROS_VALIDOS.includes(datos.genero || '')) throw new ErrorApi(400, 'El género elegido no es válido.', 'genero');
            if (String(datos.bio || '').length > 160) throw new ErrorApi(400, 'La biografía admite máximo 160 caracteres.', 'bio');
            if (datos.password !== undefined && String(datos.password).length < 8) {
                throw new ErrorApi(400, 'La contraseña debe tener al menos 8 caracteres.', 'password_nueva');
            }
            if (USUARIOS_RESERVADOS.includes(usuario.toLowerCase())) {
                throw new ErrorApi(409, 'Ese nombre de usuario ya está en uso. Prueba con otro.', 'usuario');
            }
            if (CORREOS_REGISTRADOS.includes(correo)) {
                throw new ErrorApi(409, 'Ese correo ya está registrado en otra cuenta.', 'correo');
            }

            bd.perfil = {
                nombre,
                usuario,
                correo,
                genero: datos.genero || '',
                bio: String(datos.bio || '').trim(),
                foto: datos.foto || '',
            };
            guardarBD(bd);
            return bd.perfil;
        }
    }

    throw new ErrorApi(404, 'Ruta no encontrada.');
}
