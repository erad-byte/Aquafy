
'use strict';

// ===================================
// ELEMENTOS DEL FORMULARIO
// ===================================

const formulario = document.getElementById('form-agregar-cancion');
const mensaje = document.getElementById('mensaje-formulario');

// ===================================
// MOSTRAR MENSAJES
// ===================================

function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = tipo;
}

// ===================================
// LIMPIAR FORMULARIO
// ===================================

function limpiarFormulario() {
    formulario.reset();
}

// ===================================
// AGREGAR CANCIÓN
// ===================================

async function agregarCancion(event) {
    event.preventDefault();

    const titulo = document.getElementById('titulo').value.trim();
    const artista = document.getElementById('artista').value.trim();
    const album = document.getElementById('album').value.trim();
    const genero = document.getElementById('genero').value;

    if (!titulo || !artista || !genero) {
        mostrarMensaje(
            'Completa el título, artista y género.',
            'estado_error'
        );
        return;
    }

    const nuevaCancion = {
        titulo: titulo,
        artista: artista,
        album: album,
        genero: genero,
        duracion: 180
    };

    try {
        const respuesta = await fetch('/api/canciones', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(nuevaCancion)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No se pudo agregar la canción.'
            );
        }

        mostrarMensaje(
            resultado.mensaje || 'Canción agregada correctamente.',
            'estado_exito'
        );

        limpiarFormulario();

        console.log('Canción registrada:', resultado.datos);

    } catch (error) {
        console.error('Error al agregar canción:', error);

        mostrarMensaje(
            error.message || 'No se pudo conectar con el servidor.',
            'estado_error'
        );
    }
}

// ===================================
// EVENTOS
// ===================================

formulario.addEventListener('submit', agregarCancion);
