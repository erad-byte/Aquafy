/* =====================================================================
   favoritos.js - Funcionalidad de la página "Canciones favoritas"
- Leer favoritas (GET), quitar (DELETE) y deshacer (POST)
- Ordenar la lista, resumen dinámico y reproductor simulado
   Requiere js/api.js
   ===================================================================== */
'use strict';

/* ------------------------------ Estado ------------------------------ */

const estado = {
    favoritas: [],
    orden: 'reciente',
    actualId: null,
    reproduciendo: false,
    segundos: 0,
    temporizador: null,
};

const comparadores = {
    reciente: (a, b) => b.agregadaEn - a.agregadaEn,
    titulo: (a, b) => a.titulo.localeCompare(b.titulo, 'es'),
    artista: (a, b) => a.artista.localeCompare(b.artista, 'es') || a.titulo.localeCompare(b.titulo, 'es'),
};

/* --------------------------- Elementos DOM --------------------------- */

const el = {
    lista: document.getElementById('lista-favoritas'),
    cargando: document.getElementById('favoritas-cargando'),
    vacio: document.getElementById('favoritas-vacio'),
    error: document.getElementById('favoritas-error'),
    errorTexto: document.getElementById('favoritas-error-texto'),
    reintentar: document.getElementById('favoritas-reintentar'),
    resumen: document.getElementById('resumen-favoritas'),
    orden: document.getElementById('orden-favoritas'),
    botonBanner: document.querySelector('.favoritos-portada .boton-reproducir'),
    player: {
        portada: document.querySelector('.reproductor .mini_portada'),
        titulo: document.querySelector('.reproductor .cancion h4'),
        artista: document.querySelector('.reproductor .cancion p'),
        anterior: document.querySelector('.reproductor [aria-label="Anterior"]'),
        play: document.querySelector('.reproductor .reproducir'),
        siguiente: document.querySelector('.reproductor [aria-label="Siguiente"]'),
        tiempos: document.querySelectorAll('.reproductor .barra_tiempo span'),
        progreso: document.querySelector('.reproductor .progreso'),
    },
};

const relleno = document.createElement('span');
relleno.className = 'progreso_relleno';
el.player.progreso.append(relleno);

const contenedorToasts = document.createElement('div');
contenedorToasts.className = 'toasts';
contenedorToasts.setAttribute('aria-live', 'polite');
document.body.append(contenedorToasts);

/* ------------------------------ Utilidades --------------------------- */

function crear(etiqueta, clase = '', texto = '') {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== '') nodo.textContent = texto;
    return nodo;
}

function pintarPortada(elemento, cancion) {
    const valorPortada = cancion?.portada || '';
    const esImagen = valorPortada.startsWith('data:image/') || valorPortada.startsWith('http');

    if (esImagen) {
        elemento.className = 'mini_portada';
        elemento.textContent = '';
        elemento.style.backgroundImage = `url("${valorPortada}")`;
        elemento.style.backgroundSize = 'cover';
        elemento.style.backgroundPosition = 'center';
    } else {
        elemento.className = cancion ? `mini_portada ${valorPortada}`.trim() : 'mini_portada';
        elemento.textContent = cancion ? (cancion.simbolo || '♫') : '♫';
        elemento.style.backgroundImage = '';
        elemento.style.backgroundSize = '';
        elemento.style.backgroundPosition = '';
    }
}

function formatearTiempo(totalSegundos) {
    const minutos = Math.floor(totalSegundos / 60);
    const segundos = String(Math.floor(totalSegundos % 60)).padStart(2, '0');
    return `${minutos}:${segundos}`;
}

function ordenar(lista, criterio) {
    return [...lista].sort(comparadores[criterio] || comparadores.reciente);
}

/* -------------------------- Mensajes (toast) ------------------------- */

let temporizadorToast = null;

function mostrarToast(mensaje, { tipo = 'info', textoAccion = '', accion = null } = {}) {
    clearTimeout(temporizadorToast);
    contenedorToasts.replaceChildren();

    const toast = crear('div', `toast toast_${tipo}`);
    toast.append(crear('span', '', mensaje));

    if (accion) {
        const boton = crear('button', 'toast_boton', textoAccion);
        boton.type = 'button';
        boton.addEventListener('click', () => {
            toast.remove();
            accion();
        });
        toast.append(boton);
    }

    contenedorToasts.append(toast);
    temporizadorToast = setTimeout(() => toast.remove(), 6000);
}

/* ------------------------------ Render ------------------------------- */

function crearFila(cancion, indice) {
    const fila = crear('li', 'fila-cancion');
    fila.dataset.id = cancion.id;
    fila.tabIndex = 0;

    const portada = crear('div', 'mini_portada');
    pintarPortada(portada, cancion);
    portada.setAttribute('aria-hidden', 'true');

    const textos = crear('div');
    textos.append(crear('h3', '', cancion.titulo), crear('p', '', cancion.artista));

    const bloqueTitulo = crear('div', 'titulo-cancion');
    bloqueTitulo.append(portada, textos);

    const boton = crear('button', 'boton_favorito activo', '♥');
    boton.type = 'button';
    boton.title = 'Quitar de favoritas';
    boton.setAttribute('aria-label', `Quitar ${cancion.titulo} de favoritas`);

    fila.append(
        crear('span', '', String(indice + 1)),
        bloqueTitulo,
        crear('span', '', cancion.album || '—'),
        crear('span', '', formatearTiempo(cancion.duracion)),
        boton
    );

    if (cancion.id === estado.actualId) {
        fila.classList.add('reproduciendo');
        fila.setAttribute('aria-current', 'true');
    }
    return fila;
}

function actualizarResumen() {
    const total = estado.favoritas.length;
    const artistas = new Set(estado.favoritas.map((c) => c.artista)).size;
    el.resumen.textContent =
        `${total} ${total === 1 ? 'canción' : 'canciones'} · ` +
        `${artistas} ${artistas === 1 ? 'artista' : 'artistas'}`;
}

function render() {
    el.cargando.hidden = true;
    el.error.hidden = true;

    const ordenadas = ordenar(estado.favoritas, estado.orden);
    el.lista.replaceChildren(...ordenadas.map(crearFila));
    el.vacio.hidden = ordenadas.length > 0;
    el.botonBanner.disabled = ordenadas.length === 0;
    actualizarResumen();
}

function mostrarCargando() {
    el.cargando.hidden = false;
    el.error.hidden = true;
    el.vacio.hidden = true;
    el.lista.replaceChildren();
    el.resumen.textContent = 'Cargando…';
}

function mostrarErrorCarga(mensaje) {
    el.cargando.hidden = true;
    el.vacio.hidden = true;
    el.errorTexto.textContent = mensaje;
    el.error.hidden = false;
    el.resumen.textContent = 'No se pudo cargar la lista';
}

/* ---------------------------- Operaciones ---------------------------- */

async function cargarFavoritas() {
    mostrarCargando();
    try {
        estado.favoritas = await peticion('GET', '/favoritos');
        render();
    } catch (err) {
        mostrarErrorCarga(err.message);
    }
}

async function quitarFavorita(id, fila, boton) {
    const cancion = estado.favoritas.find((c) => c.id === id);
    if (!cancion) return;

    boton.disabled = true;
    let yaNoExistia = false;

    try {
        await peticion('DELETE', `/favoritos/${id}`);
    } catch (err) {
        if (err.estado !== 404) {
            boton.disabled = false;
            mostrarToast(err.message, { tipo: 'error' });
            return;
        }
        yaNoExistia = true; // otro dispositivo ya la había quitado
    }

    fila.classList.add('saliendo');
    await esperar(250);

    if (estado.actualId === id) detenerReproduccion();
    estado.favoritas = estado.favoritas.filter((c) => c.id !== id);
    render();

    if (yaNoExistia) {
        mostrarToast(`“${cancion.titulo}” ya no estaba en tus favoritas.`);
    } else {
        mostrarToast(`“${cancion.titulo}” se quitó de tus favoritas.`, {
            textoAccion: 'Deshacer',
            accion: () => deshacerQuitar(cancion),
        });
    }
}

async function deshacerQuitar(cancion) {
    try {
        const restaurada = await peticion('POST', '/favoritos', cancion);
        estado.favoritas.push(restaurada);
        render();

        const fila = el.lista.querySelector(`[data-id="${restaurada.id}"]`);
        if (fila) fila.classList.add('recien_agregada');
        mostrarToast(`“${restaurada.titulo}” volvió a tus favoritas.`);
    } catch (err) {
        mostrarToast(err.message, { tipo: 'error' });
    }
}

/* ---------------------- Reproductor (simulado) ----------------------- */

const cancionActual = () => estado.favoritas.find((c) => c.id === estado.actualId) || null;

function actualizarReproductor() {
    const cancion = cancionActual();
    const p = el.player;
    const icono = estado.reproduciendo ? '⏸' : '▶';
    const accion = estado.reproduciendo ? 'Pausar' : 'Reproducir';

    p.titulo.textContent = cancion ? cancion.titulo : 'Selecciona una canción';
    p.artista.textContent = cancion ? cancion.artista : 'Aquafy';
    pintarPortada(p.portada, cancion);

    p.play.textContent = icono;
    p.play.setAttribute('aria-label', accion);
    el.botonBanner.textContent = icono;
    el.botonBanner.setAttribute('aria-label', `${accion} canciones favoritas`);

    p.tiempos[0].textContent = formatearTiempo(estado.segundos);
    p.tiempos[1].textContent = cancion ? formatearTiempo(cancion.duracion) : '0:00';
    relleno.style.width = cancion ? `${(estado.segundos / cancion.duracion) * 100}%` : '0%';
}

function marcarFilaActual() {
    el.lista.querySelectorAll('.fila-cancion').forEach((fila) => {
        const activa = Number(fila.dataset.id) === estado.actualId;
        fila.classList.toggle('reproduciendo', activa);
        if (activa) fila.setAttribute('aria-current', 'true');
        else fila.removeAttribute('aria-current');
    });
}

function arrancarTemporizador() {
    clearInterval(estado.temporizador);
    estado.temporizador = setInterval(avanzarSegundo, 1000);
}

function avanzarSegundo() {
    const cancion = cancionActual();
    if (!cancion) return detenerReproduccion();

    estado.segundos += 1;
    if (estado.segundos >= cancion.duracion) return cambiarCancion(1);
    actualizarReproductor();
}

function iniciarCancion(cancion) {
    estado.actualId = cancion.id;
    estado.segundos = 0;
    estado.reproduciendo = true;
    arrancarTemporizador();
    actualizarReproductor();
    marcarFilaActual();
}

function detenerReproduccion() {
    clearInterval(estado.temporizador);
    estado.actualId = null;
    estado.reproduciendo = false;
    estado.segundos = 0;
    actualizarReproductor();
    marcarFilaActual();
}

function reproducir(id) {
    const cancion = estado.favoritas.find((c) => c.id === id);
    if (!cancion) return;
    if (estado.actualId === id) return alternarReproduccion();
    iniciarCancion(cancion);
}

function alternarReproduccion() {
    if (estado.actualId === null) {
        const [primera] = ordenar(estado.favoritas, estado.orden);
        if (primera) iniciarCancion(primera);
        return;
    }

    estado.reproduciendo = !estado.reproduciendo;
    if (estado.reproduciendo) arrancarTemporizador();
    else clearInterval(estado.temporizador);
    actualizarReproductor();
}

function cambiarCancion(direccion) {
    const lista = ordenar(estado.favoritas, estado.orden);
    if (lista.length === 0) return;

    const posicion = lista.findIndex((c) => c.id === estado.actualId);
    const siguiente = lista[(posicion + direccion + lista.length) % lista.length];
    iniciarCancion(siguiente);
}

function irAnterior() {
    // Como en Spotify: si ya avanzó más de 3 s, reinicia la canción actual
    if (estado.actualId !== null && estado.segundos > 3) {
        estado.segundos = 0;
        return actualizarReproductor();
    }
    cambiarCancion(-1);
}

/* ------------------------------ Eventos ------------------------------ */

el.lista.addEventListener('click', (evento) => {
    const fila = evento.target.closest('.fila-cancion');
    if (!fila) return;

    const id = Number(fila.dataset.id);
    const boton = evento.target.closest('.boton_favorito');

    if (boton) quitarFavorita(id, fila, boton);
    else reproducir(id);
});

el.lista.addEventListener('keydown', (evento) => {
    const esFila = evento.target.classList.contains('fila-cancion');
    if (esFila && (evento.key === 'Enter' || evento.key === ' ')) {
        evento.preventDefault();
        reproducir(Number(evento.target.dataset.id));
    }
});

el.orden.addEventListener('change', () => {
    estado.orden = el.orden.value;
    render();
});

el.reintentar.addEventListener('click', cargarFavoritas);
el.botonBanner.addEventListener('click', alternarReproduccion);
el.player.play.addEventListener('click', alternarReproduccion);
el.player.siguiente.addEventListener('click', () => cambiarCancion(1));
el.player.anterior.addEventListener('click', irAnterior);

cargarFavoritas();