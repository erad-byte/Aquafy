/* Funcionalidad de la página "Mi biblioteca".
   Requiere js/api.js y el servidor de canciones de Aquafy. */
'use strict';

const bibliotecaEstado = {
    canciones: [],
    vista: 'todo',
    actualId: null,
    reproduciendo: false,
    segundos: 0,
    temporizador: null,
    pendienteEliminar: null,
};

const bibliotecaElementos = {
    lista: document.getElementById('lista-biblioteca'),
    cargando: document.getElementById('biblioteca-cargando'),
    vacia: document.getElementById('biblioteca-vacia'),
    error: document.getElementById('biblioteca-error'),
    errorTexto: document.getElementById('biblioteca-error-texto'),
    reintentar: document.getElementById('biblioteca-reintentar'),
    resumen: document.querySelector('.biblioteca-cantidad'),
    botonBanner: document.querySelector('.biblioteca-portada .boton-reproducir'),
    filtros: document.querySelector('.biblioteca-filtros'),
    dialogoEliminar: document.getElementById('dialogo-eliminar'),
    dialogoMensaje: document.getElementById('dialogo-eliminar-mensaje'),
    cancelarEliminar: document.getElementById('cancelar-eliminar'),
    confirmarEliminar: document.getElementById('confirmar-eliminar'),
    encabezados: {
        titulo: document.querySelector('[data-columna="titulo"]'),
        album: document.querySelector('[data-columna="album"]'),
        duracion: document.querySelector('[data-columna="duracion"]'),
    },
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

const bibliotecaRelleno = document.createElement('span');
bibliotecaRelleno.className = 'progreso_relleno';
bibliotecaElementos.player.progreso.append(bibliotecaRelleno);

const bibliotecaToasts = document.createElement('div');
bibliotecaToasts.className = 'toasts';
bibliotecaToasts.setAttribute('aria-live', 'polite');
document.body.append(bibliotecaToasts);
let bibliotecaTemporizadorToast;

function bibliotecaCrear(etiqueta, clase = '', texto = '') {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== '') nodo.textContent = texto;
    return nodo;
}

function bibliotecaPintarPortada(elemento, cancion, textoFallback = '♫') {
    const portada = cancion?.portada || '';
    const esImagen = portada.startsWith('data:image/') || portada.startsWith('http');

    if (esImagen) {
        elemento.className = 'mini_portada';
        elemento.textContent = '';
        elemento.style.backgroundImage = `url("${portada}")`;
        elemento.style.backgroundSize = 'cover';
        elemento.style.backgroundPosition = 'center';
    } else {
        elemento.className = `mini_portada ${portada}`.trim();
        elemento.textContent = cancion ? (textoFallback || cancion.simbolo || '♫') : '♫';
        elemento.style.backgroundImage = '';
        elemento.style.backgroundSize = '';
        elemento.style.backgroundPosition = '';
    }
}

function bibliotecaFormatoTiempo(segundos) {
    const valor = Math.max(0, Number(segundos) || 0);
    return `${Math.floor(valor / 60)}:${String(Math.floor(valor % 60)).padStart(2, '0')}`;
}

function bibliotecaToast(mensaje, tipo = 'info') {
    clearTimeout(bibliotecaTemporizadorToast);
    const toast = bibliotecaCrear('div', `toast${tipo === 'error' ? ' toast_error' : ''}`, mensaje);
    bibliotecaToasts.replaceChildren(toast);
    bibliotecaTemporizadorToast = setTimeout(() => toast.remove(), 4000);
}

function bibliotecaResumen() {
    const artistas = new Set(bibliotecaEstado.canciones.map((c) => c.artista)).size;
    const total = bibliotecaEstado.canciones.length;
    bibliotecaElementos.resumen.textContent =
        `${total} ${total === 1 ? 'canción' : 'canciones'} · ` +
        `${artistas} ${artistas === 1 ? 'artista' : 'artistas'}`;
}

function bibliotecaAgrupar(clave) {
    const grupos = new Map();
    bibliotecaEstado.canciones.forEach((cancion) => {
        const valor = String(cancion[clave] || (clave === 'album' ? 'Sin álbum' : 'Artista desconocido'));
        if (!grupos.has(valor)) grupos.set(valor, []);
        grupos.get(valor).push(cancion);
    });
    return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'));
}

function bibliotecaCrearFilaCancion(cancion, indice) {
    const fila = bibliotecaCrear('li', 'fila-cancion');
    fila.dataset.reproducirId = cancion.id;

    const portada = bibliotecaCrear('div', 'mini_portada');
    bibliotecaPintarPortada(portada, cancion, cancion.simbolo || '♫');
    portada.setAttribute('aria-hidden', 'true');

    const textos = bibliotecaCrear('div');
    textos.append(
        bibliotecaCrear('h3', '', cancion.titulo || 'Sin título'),
        bibliotecaCrear('p', '', cancion.artista || 'Artista desconocido')
    );

    const bloqueTitulo = bibliotecaCrear('div', 'titulo-cancion');
    bloqueTitulo.tabIndex = 0;
    bloqueTitulo.setAttribute('role', 'button');
    bloqueTitulo.setAttribute('aria-label', `Reproducir ${cancion.titulo} de ${cancion.artista}`);
    bloqueTitulo.append(portada, textos);

    const acciones = bibliotecaCrear('div', 'acciones-biblioteca');
    const botonMenu = bibliotecaCrear('button', 'boton-opciones-cancion', '⋮');
    botonMenu.type = 'button';
    botonMenu.setAttribute('aria-label', `Opciones de ${cancion.titulo}`);
    botonMenu.setAttribute('aria-expanded', 'false');
    botonMenu.setAttribute('aria-haspopup', 'menu');

    const menu = bibliotecaCrear('div', 'menu-opciones-cancion');
    menu.hidden = true;
    menu.setAttribute('role', 'menu');
    menu.append(
        bibliotecaCrearOpcionMenu('favorito', '♥  Agregar a favoritos'),
        bibliotecaCrearOpcionMenu('eliminar', 'Eliminar canción', true)
    );
    acciones.append(botonMenu, menu);

    fila.append(
        bibliotecaCrear('span', '', String(indice + 1)),
        bloqueTitulo,
        bibliotecaCrear('span', '', cancion.album || 'Sin álbum'),
        bibliotecaCrear('span', '', bibliotecaFormatoTiempo(cancion.duracion)),
        acciones
    );

    if (Number(cancion.id) === Number(bibliotecaEstado.actualId)) {
        fila.classList.add('reproduciendo');
        fila.setAttribute('aria-current', 'true');
    }
    return fila;
}

function bibliotecaCrearOpcionMenu(accion, texto, peligro = false) {
    const boton = bibliotecaCrear('button', `opcion-menu-cancion${peligro ? ' opcion-peligro' : ''}`, texto);
    boton.type = 'button';
    boton.dataset.accionCancion = accion;
    boton.setAttribute('role', 'menuitem');
    return boton;
}

function bibliotecaCrearFilaGrupo(nombre, canciones, indice, tipo) {
    const fila = bibliotecaCrear('li', 'fila-cancion');
    const primera = canciones[0];
    fila.dataset.reproducirId = primera.id;

    const esArtista = tipo === 'artistas';
    const artistas = [...new Set(canciones.map((c) => c.artista).filter(Boolean))];
    const albumes = [...new Set(canciones.map((c) => c.album).filter(Boolean))];
    const duracion = canciones.reduce((suma, cancion) => suma + (Number(cancion.duracion) || 0), 0);
    const nombreSecundario = esArtista
        ? `${albumes.length} ${albumes.length === 1 ? 'álbum' : 'álbumes'}`
        : (artistas.join(', ') || 'Artista desconocido');

    const portada = bibliotecaCrear('div', 'mini_portada');
    bibliotecaPintarPortada(portada, primera, esArtista ? '♙' : (primera.simbolo || '♫'));
    portada.setAttribute('aria-hidden', 'true');
    const textos = bibliotecaCrear('div');
    textos.append(
        bibliotecaCrear('h3', '', nombre),
        bibliotecaCrear('p', '', nombreSecundario)
    );
    const bloqueTitulo = bibliotecaCrear('div', 'titulo-cancion');
    bloqueTitulo.tabIndex = 0;
    bloqueTitulo.setAttribute('role', 'button');
    bloqueTitulo.append(portada, textos);

    fila.append(
        bibliotecaCrear('span', '', String(indice + 1)),
        bloqueTitulo,
        bibliotecaCrear('span', '', esArtista ? albumes.length : `${canciones.length} canciones`),
        bibliotecaCrear('span', '', esArtista ? `${canciones.length} canciones` : bibliotecaFormatoTiempo(duracion)),
        bibliotecaCrear('span', 'biblioteca-indicador', '▶')
    );
    fila.setAttribute('aria-label', `Reproducir canciones de ${nombre}`);
    return fila;
}

function bibliotecaActualizarEncabezados() {
    const esArtista = bibliotecaEstado.vista === 'artistas';
    const esAlbum = bibliotecaEstado.vista === 'albumes';
    bibliotecaElementos.encabezados.titulo.textContent = esArtista ? 'Artista' : esAlbum ? 'Álbum' : 'Título';
    bibliotecaElementos.encabezados.album.textContent = esArtista ? 'Álbumes' : esAlbum ? 'Canciones' : 'Álbum';
    bibliotecaElementos.encabezados.duracion.textContent = esArtista ? 'Canciones' : esAlbum ? 'Duración total' : 'Duración';
}

function bibliotecaRender() {
    const filas = bibliotecaEstado.vista === 'artistas'
        ? bibliotecaAgrupar('artista').map(([nombre, canciones], indice) => bibliotecaCrearFilaGrupo(nombre, canciones, indice, 'artistas'))
        : bibliotecaEstado.vista === 'albumes'
            ? bibliotecaAgrupar('album').map(([nombre, canciones], indice) => bibliotecaCrearFilaGrupo(nombre, canciones, indice, 'albumes'))
            : bibliotecaEstado.canciones.map(bibliotecaCrearFilaCancion);

    bibliotecaElementos.cargando.hidden = true;
    bibliotecaElementos.error.hidden = true;
    bibliotecaElementos.vacia.hidden = filas.length > 0;
    bibliotecaElementos.lista.replaceChildren(...filas);
    bibliotecaElementos.botonBanner.disabled = bibliotecaEstado.canciones.length === 0;
    bibliotecaActualizarEncabezados();
    bibliotecaResumen();
    bibliotecaMarcarFilaActual();
}

function bibliotecaMostrarCargando() {
    bibliotecaElementos.cargando.hidden = false;
    bibliotecaElementos.error.hidden = true;
    bibliotecaElementos.vacia.hidden = true;
    bibliotecaElementos.lista.replaceChildren();
    bibliotecaElementos.resumen.textContent = 'Cargando colección…';
}

function bibliotecaMostrarError(mensaje) {
    bibliotecaElementos.cargando.hidden = true;
    bibliotecaElementos.vacia.hidden = true;
    bibliotecaElementos.errorTexto.textContent = mensaje;
    bibliotecaElementos.error.hidden = false;
    bibliotecaElementos.resumen.textContent = 'No se pudo cargar la colección';
}

async function bibliotecaCargar() {
    bibliotecaMostrarCargando();
    try {
        bibliotecaEstado.canciones = await peticion('GET', '/canciones');
        bibliotecaRender();
    } catch (error) {
        console.error('Error al cargar Mi biblioteca:', error);
        bibliotecaMostrarError(error.message || 'No se pudieron cargar las canciones.');
    }
}

function bibliotecaCerrarMenus(excepto = null) {
    bibliotecaElementos.lista.querySelectorAll('.menu-opciones-cancion').forEach((menu) => {
        if (menu === excepto) return;
        menu.hidden = true;
        menu.parentElement.querySelector('.boton-opciones-cancion')?.setAttribute('aria-expanded', 'false');
    });
}

async function bibliotecaAgregarAFavoritos(cancion) {
    try {
        await peticion('POST', '/favoritos', { id: cancion.id });
        bibliotecaToast(`“${cancion.titulo}” se agregó a tus favoritas.`);
    } catch (error) {
        if (error.estado === 409) {
            bibliotecaToast(`“${cancion.titulo}” ya está en tus favoritas.`);
        } else {
            bibliotecaToast(error.message || 'No se pudo agregar a favoritas.', 'error');
        }
    }
}

function bibliotecaMostrarConfirmacion(cancion) {
    bibliotecaEstado.pendienteEliminar = cancion;
    bibliotecaElementos.dialogoMensaje.textContent =
        `“${cancion.titulo}” se eliminará del catálogo y también se quitará de favoritas si está ahí.`;
    bibliotecaElementos.confirmarEliminar.disabled = false;
    bibliotecaElementos.confirmarEliminar.textContent = 'Eliminar canción';
    bibliotecaElementos.dialogoEliminar.showModal();
    bibliotecaElementos.cancelarEliminar.focus();
}

async function bibliotecaConfirmarEliminar() {
    const cancion = bibliotecaEstado.pendienteEliminar;
    if (!cancion) return;

    bibliotecaElementos.confirmarEliminar.disabled = true;
    bibliotecaElementos.cancelarEliminar.disabled = true;
    bibliotecaElementos.confirmarEliminar.textContent = 'Eliminando…';
    try {
        await peticion('DELETE', `/canciones/${cancion.id}`);
        if (Number(bibliotecaEstado.actualId) === Number(cancion.id)) bibliotecaDetener();
        bibliotecaEstado.canciones = bibliotecaEstado.canciones.filter((item) => Number(item.id) !== Number(cancion.id));
        bibliotecaElementos.dialogoEliminar.close();
        bibliotecaRender();
        bibliotecaToast(`“${cancion.titulo}” se eliminó.`);
    } catch (error) {
        bibliotecaToast(error.message || 'No se pudo eliminar la canción.', 'error');
    } finally {
        bibliotecaElementos.confirmarEliminar.disabled = false;
        bibliotecaElementos.cancelarEliminar.disabled = false;
        bibliotecaElementos.confirmarEliminar.textContent = 'Eliminar canción';
    }
}

function bibliotecaCancionActual() {
    return bibliotecaEstado.canciones.find((c) => Number(c.id) === Number(bibliotecaEstado.actualId)) || null;
}

function bibliotecaActualizarReproductor() {
    const cancion = bibliotecaCancionActual();
    const player = bibliotecaElementos.player;
    const etiqueta = bibliotecaEstado.reproduciendo ? 'Pausar' : 'Reproducir';

    player.titulo.textContent = cancion ? cancion.titulo : 'Selecciona una canción';
    player.artista.textContent = cancion ? cancion.artista : 'Aquafy';
    bibliotecaPintarPortada(player.portada, cancion, cancion?.simbolo || '♫');
    player.play.textContent = bibliotecaEstado.reproduciendo ? '⏸' : '▶';
    player.play.setAttribute('aria-label', etiqueta);
    bibliotecaElementos.botonBanner.textContent = bibliotecaEstado.reproduciendo ? '⏸' : '▶';
    bibliotecaElementos.botonBanner.setAttribute('aria-label', `${etiqueta} biblioteca`);
    player.tiempos[0].textContent = bibliotecaFormatoTiempo(bibliotecaEstado.segundos);
    player.tiempos[1].textContent = cancion ? bibliotecaFormatoTiempo(cancion.duracion) : '0:00';
    bibliotecaRelleno.style.width = cancion && cancion.duracion
        ? `${Math.min(100, (bibliotecaEstado.segundos / cancion.duracion) * 100)}%`
        : '0%';
}

function bibliotecaMarcarFilaActual() {
    bibliotecaElementos.lista.querySelectorAll('.fila-cancion').forEach((fila) => {
        const activa = Number(fila.dataset.reproducirId) === Number(bibliotecaEstado.actualId);
        fila.classList.toggle('reproduciendo', activa);
        if (activa) fila.setAttribute('aria-current', 'true');
        else fila.removeAttribute('aria-current');
    });
}

function bibliotecaArrancarTemporizador() {
    clearInterval(bibliotecaEstado.temporizador);
    bibliotecaEstado.temporizador = setInterval(() => {
        const cancion = bibliotecaCancionActual();
        if (!cancion) return bibliotecaDetener();
        bibliotecaEstado.segundos += 1;
        if (bibliotecaEstado.segundos >= Number(cancion.duracion || 0)) return bibliotecaCambiarCancion(1);
        bibliotecaActualizarReproductor();
    }, 1000);
}

function bibliotecaIniciar(cancion) {
    bibliotecaEstado.actualId = cancion.id;
    bibliotecaEstado.segundos = 0;
    bibliotecaEstado.reproduciendo = true;
    bibliotecaArrancarTemporizador();
    bibliotecaActualizarReproductor();
    bibliotecaRender();
}

function bibliotecaDetener() {
    clearInterval(bibliotecaEstado.temporizador);
    bibliotecaEstado.actualId = null;
    bibliotecaEstado.segundos = 0;
    bibliotecaEstado.reproduciendo = false;
    bibliotecaActualizarReproductor();
    bibliotecaMarcarFilaActual();
}

function bibliotecaAlternar() {
    if (bibliotecaEstado.actualId === null) {
        const primera = bibliotecaEstado.canciones[0];
        if (primera) bibliotecaIniciar(primera);
        return;
    }
    bibliotecaEstado.reproduciendo = !bibliotecaEstado.reproduciendo;
    if (bibliotecaEstado.reproduciendo) bibliotecaArrancarTemporizador();
    else clearInterval(bibliotecaEstado.temporizador);
    bibliotecaActualizarReproductor();
}

function bibliotecaCambiarCancion(direccion) {
    const canciones = bibliotecaEstado.canciones;
    if (!canciones.length) return;
    const indice = canciones.findIndex((c) => Number(c.id) === Number(bibliotecaEstado.actualId));
    const siguiente = canciones[(indice + direccion + canciones.length) % canciones.length];
    bibliotecaIniciar(siguiente);
}

bibliotecaElementos.filtros.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-vista]');
    if (!boton) return;
    bibliotecaEstado.vista = boton.dataset.vista;
    bibliotecaElementos.filtros.querySelectorAll('[data-vista]').forEach((filtro) => {
        const activo = filtro === boton;
        filtro.classList.toggle('activo', activo);
        filtro.setAttribute('aria-pressed', String(activo));
    });
    bibliotecaRender();
});

bibliotecaElementos.lista.addEventListener('click', (evento) => {
    const fila = evento.target.closest('[data-reproducir-id]');
    if (!fila) return;

    const botonOpciones = evento.target.closest('.boton-opciones-cancion');
    if (botonOpciones) {
        evento.stopPropagation();
        const menu = botonOpciones.parentElement.querySelector('.menu-opciones-cancion');
        const abrir = menu.hidden;
        bibliotecaCerrarMenus(menu);
        menu.hidden = !abrir;
        botonOpciones.setAttribute('aria-expanded', String(abrir));
        return;
    }

    const opcionMenu = evento.target.closest('[data-accion-cancion]');
    if (opcionMenu) {
        evento.stopPropagation();
        const cancion = bibliotecaEstado.canciones.find((c) => Number(c.id) === Number(fila.dataset.reproducirId));
        bibliotecaCerrarMenus();
        if (!cancion) return;
        if (opcionMenu.dataset.accionCancion === 'favorito') bibliotecaAgregarAFavoritos(cancion);
        if (opcionMenu.dataset.accionCancion === 'eliminar') bibliotecaMostrarConfirmacion(cancion);
        return;
    }

    if (evento.target.closest('.menu-opciones-cancion')) return;
    const cancion = bibliotecaEstado.canciones.find((c) => Number(c.id) === Number(fila.dataset.reproducirId));
    if (cancion) bibliotecaIniciar(cancion);
});

bibliotecaElementos.lista.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter' && evento.key !== ' ') return;
    const fila = evento.target.closest('.titulo-cancion[role="button"]');
    if (!fila) return;
    evento.preventDefault();
    const id = fila.closest('[data-reproducir-id]')?.dataset.reproducirId;
    const cancion = bibliotecaEstado.canciones.find((c) => Number(c.id) === Number(id));
    if (cancion) bibliotecaIniciar(cancion);
});

document.addEventListener('click', (evento) => {
    if (!evento.target.closest('.acciones-biblioteca')) bibliotecaCerrarMenus();
});

document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') bibliotecaCerrarMenus();
});

bibliotecaElementos.cancelarEliminar.addEventListener('click', () => bibliotecaElementos.dialogoEliminar.close());
bibliotecaElementos.confirmarEliminar.addEventListener('click', bibliotecaConfirmarEliminar);
bibliotecaElementos.dialogoEliminar.addEventListener('click', (evento) => {
    if (evento.target === bibliotecaElementos.dialogoEliminar && !bibliotecaElementos.confirmarEliminar.disabled) {
        bibliotecaElementos.dialogoEliminar.close();
    }
});
bibliotecaElementos.dialogoEliminar.addEventListener('cancel', (evento) => {
    if (bibliotecaElementos.confirmarEliminar.disabled) evento.preventDefault();
});
bibliotecaElementos.dialogoEliminar.addEventListener('close', () => {
    bibliotecaEstado.pendienteEliminar = null;
});

bibliotecaElementos.botonBanner.addEventListener('click', bibliotecaAlternar);
bibliotecaElementos.player.play.addEventListener('click', bibliotecaAlternar);
bibliotecaElementos.player.anterior.addEventListener('click', () => {
    if (bibliotecaEstado.actualId !== null && bibliotecaEstado.segundos > 3) {
        bibliotecaEstado.segundos = 0;
        bibliotecaActualizarReproductor();
    } else {
        bibliotecaCambiarCancion(-1);
    }
});
bibliotecaElementos.player.siguiente.addEventListener('click', () => bibliotecaCambiarCancion(1));
bibliotecaElementos.reintentar.addEventListener('click', bibliotecaCargar);

bibliotecaActualizarReproductor();
bibliotecaCargar();