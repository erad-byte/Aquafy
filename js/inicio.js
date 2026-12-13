'use strict';

// ===================================
// BIENVENIDA DEL USUARIO
// ===================================

function mostrarBienvenida() {
    const elementoBienvenida = document.getElementById('bienvenida-usuario');

    if (!elementoBienvenida) return;

    try {
        const usuarioActivo = JSON.parse(
            localStorage.getItem('usuarioActivo')
        );

        if (usuarioActivo && usuarioActivo.nombre) {
            elementoBienvenida.textContent =
                `¡Bienvenido, ${usuarioActivo.nombre}!`;
        } else {
            elementoBienvenida.textContent = '¡Bienvenido a Aquafy!';
        }

    } catch (error) {
        console.error('No se pudo obtener el usuario:', error);
        elementoBienvenida.textContent = '¡Bienvenido a Aquafy!';
    }
}

// ===================================
// CERRAR SESIÓN
// ===================================

function configurarCerrarSesion() {
    const enlaceCerrarSesion = document.querySelector('.cerrar_sesion a');

    if (!enlaceCerrarSesion) return;

    enlaceCerrarSesion.addEventListener('click', function (event) {
        event.preventDefault();

        localStorage.removeItem('usuarioActivo');

        window.location.href = 'index.html';
    });
}

// ===================================
// FORMATO DE DURACIÓN
// ===================================

function formatearDuracion(segundos) {
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    return `${minutos}:${String(resto).padStart(2, '0')}`;
}

// ===================================
// PINTAR PORTADA (IMAGEN O CLASE)
// ===================================

function aplicarPortada(elemento, claseBase, cancion) {
    const valorPortada = cancion?.portada || '';
    const esImagen = valorPortada.startsWith('data:image/') || valorPortada.startsWith('http');

    if (esImagen) {
        elemento.className = claseBase;
        elemento.textContent = '';
        elemento.style.backgroundImage = `url("${valorPortada}")`;
        elemento.style.backgroundSize = 'cover';
        elemento.style.backgroundPosition = 'center';
    } else {
        elemento.className = `${claseBase} ${valorPortada}`.trim();
        elemento.textContent = cancion?.simbolo || '♫';
        elemento.style.backgroundImage = '';
        elemento.style.backgroundSize = '';
        elemento.style.backgroundPosition = '';
    }
}

// ===================================
// REPRODUCTOR VISUAL
// ===================================

function seleccionarCancion(cancion) {
    const reproductor = document.querySelector('.reproductor');

    if (!reproductor) return;

    const portada = reproductor.querySelector('.mini_portada');
    const titulo = reproductor.querySelector('.cancion h4');
    const artista = reproductor.querySelector('.cancion p');

    aplicarPortada(portada, 'mini_portada', cancion);

    titulo.textContent = cancion.titulo;
    artista.textContent = cancion.artista;

    console.log('Canción seleccionada:', cancion.titulo);
}

// ===================================
// MOSTRAR CANCIONES
// ===================================

function mostrarCanciones(canciones) {
    const contenedor = document.getElementById('contenedor-canciones');

    if (!contenedor) return;

    contenedor.replaceChildren();

    if (!canciones.length) {
        contenedor.textContent = 'No hay canciones disponibles.';
        return;
    }

    canciones.forEach(function (cancion) {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';
        tarjeta.dataset.id = cancion.id;
        tarjeta.tabIndex = 0;
        tarjeta.setAttribute(
            'aria-label',
            `Seleccionar ${cancion.titulo} de ${cancion.artista}`
        );

        const portada = document.createElement('div');
        aplicarPortada(portada, 'portada', cancion);

        const titulo = document.createElement('h3');
        titulo.textContent = cancion.titulo;

        const artista = document.createElement('p');
        artista.textContent = cancion.artista;

        const duracion = document.createElement('p');
        duracion.textContent = formatearDuracion(cancion.duracion);

        tarjeta.append(portada, titulo, artista, duracion);

        tarjeta.addEventListener('click', function () {
            seleccionarCancion(cancion);
        });

        tarjeta.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                seleccionarCancion(cancion);
            }
        });

        contenedor.appendChild(tarjeta);
    });
}

// ===================================
// CONSULTAR API
// ===================================

async function cargarCanciones() {
    const contenedor = document.getElementById('contenedor-canciones');

    try {
        const respuesta = await fetch('/api/canciones');

        if (!respuesta.ok) {
            throw new Error('No se pudieron obtener las canciones.');
        }

        const resultado = await respuesta.json();

        mostrarCanciones(resultado.datos);

    } catch (error) {
        console.error('Error al cargar canciones:', error);

        contenedor.textContent =
            'No se pudieron cargar las canciones. Comprueba que el servidor esté funcionando.';
    }
}

// ===================================
// INICIALIZAR INICIO
// ===================================

document.addEventListener('DOMContentLoaded', function () {
    mostrarBienvenida();
    configurarCerrarSesion();
    cargarCanciones();
});