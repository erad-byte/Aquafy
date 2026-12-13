
'use strict';

const campoBusqueda = document.getElementById('campo-busqueda');
const botonBuscar = document.getElementById('btn-buscar');
const filtroGenero = document.getElementById('filtro-genero');
const contenedorResultados = document.getElementById('resultados-busqueda');

let canciones = [];

function formatearDuracion(segundos) {
    const minutos = Math.floor(segundos / 60);
    const segundosRestantes = segundos % 60;

    return `${minutos}:${String(segundosRestantes).padStart(2, '0')}`;
}

function mostrarResultados(lista) {
    contenedorResultados.innerHTML = '';

    if (lista.length === 0) {
        contenedorResultados.innerHTML =
            '<p>No se encontraron canciones.</p>';
        return;
    }

    lista.forEach(cancion => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta';

        const portada = document.createElement('div');
        portada.className = `portada ${cancion.portada}`;
        portada.textContent = cancion.simbolo || '♫';

        const titulo = document.createElement('h3');
        titulo.textContent = cancion.titulo;

        const artista = document.createElement('p');
        artista.textContent = cancion.artista;

        const album = document.createElement('p');
        album.textContent = cancion.album || 'Sin álbum';

        const genero = document.createElement('p');
        genero.textContent = cancion.genero;

        const duracion = document.createElement('p');
        duracion.textContent = formatearDuracion(cancion.duracion);

        tarjeta.append(
            portada,
            titulo,
            artista,
            album,
            genero,
            duracion
        );

        tarjeta.addEventListener('click', () => {
            seleccionarCancion(cancion);
        });

        contenedorResultados.appendChild(tarjeta);
    });
}

function seleccionarCancion(cancion) {
    const miniPortada = document.querySelector('.mini_portada');
    const reproductor = document.querySelector('.cancion');

    if (!miniPortada || !reproductor) return;

    miniPortada.className = `mini_portada ${cancion.portada}`;
    miniPortada.textContent = cancion.simbolo || '♫';

    const titulo = reproductor.querySelector('h4');
    const artista = reproductor.querySelector('p');

    titulo.textContent = cancion.titulo;
    artista.textContent = cancion.artista;
}

function buscarCanciones() {
    const texto = campoBusqueda.value.trim().toLowerCase();
    const generoSeleccionado = filtroGenero.value;

    const resultados = canciones.filter(cancion => {
        const coincideTexto =
            cancion.titulo.toLowerCase().includes(texto) ||
            cancion.artista.toLowerCase().includes(texto) ||
            (cancion.album || '').toLowerCase().includes(texto);

        const coincideGenero =
            !generoSeleccionado || cancion.genero === generoSeleccionado;

        return coincideTexto && coincideGenero;
    });

    mostrarResultados(resultados);
}

async function cargarCanciones() {
    try {
        const respuesta = await fetch('/api/canciones');

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las canciones.');
        }

        const resultado = await respuesta.json();

        canciones = resultado.datos || [];

        mostrarResultados(canciones);

    } catch (error) {
        console.error('Error al cargar canciones:', error);

        contenedorResultados.innerHTML =
            '<p>Error al conectar con el servidor.</p>';
    }
}

botonBuscar.addEventListener('click', buscarCanciones);

campoBusqueda.addEventListener('input', buscarCanciones);

filtroGenero.addEventListener('change', buscarCanciones);

cargarCanciones();
