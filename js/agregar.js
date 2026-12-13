'use strict';

// ===================================
// ELEMENTOS DEL FORMULARIO
// ===================================

const formulario = document.getElementById('form-agregar-cancion');
const mensaje = document.getElementById('mensaje-formulario');
const inputPortada = document.getElementById('portada');
const TAMANO_MAX_PORTADA = 2 * 1024 * 1024; // 2 MB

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
// PROCESAR IMAGEN DE PORTADA
// ===================================

function redimensionarPortada(archivo, lado = 300) {
    return new Promise((resolver, rechazar) => {
        const url = URL.createObjectURL(archivo);
        const imagen = new Image();

        imagen.onload = () => {
            const lienzo = document.createElement('canvas');
            lienzo.width = lado;
            lienzo.height = lado;

            const corte = Math.min(imagen.width, imagen.height);
            const x = (imagen.width - corte) / 2;
            const y = (imagen.height - corte) / 2;
            lienzo.getContext('2d').drawImage(imagen, x, y, corte, corte, 0, 0, lado, lado);

            URL.revokeObjectURL(url);
            resolver(lienzo.toDataURL('image/jpeg', 0.85));
        };

        imagen.onerror = () => {
            URL.revokeObjectURL(url);
            rechazar(new Error('No se pudo leer la imagen seleccionada.'));
        };

        imagen.src = url;
    });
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
    const archivoPortada = inputPortada ? inputPortada.files[0] : null;

    if (!titulo || !artista || !genero) {
        mostrarMensaje(
            'Completa el título, artista y género.',
            'estado_error'
        );
        return;
    }

    let portadaBase64 = '';

    if (archivoPortada) {
        if (!archivoPortada.type.startsWith('image/')) {
            mostrarMensaje('El archivo de portada debe ser una imagen (JPG, PNG, WEBP...).', 'estado_error');
            return;
        }
        if (archivoPortada.size > TAMANO_MAX_PORTADA) {
            mostrarMensaje('La imagen de portada pesa más de 2 MB. Elige una más ligera.', 'estado_error');
            return;
        }
        try {
            portadaBase64 = await redimensionarPortada(archivoPortada);
        } catch (err) {
            mostrarMensaje(err.message, 'estado_error');
            return;
        }
    }

    const nuevaCancion = {
        titulo: titulo,
        artista: artista,
        album: album,
        genero: genero,
        duracion: 180,
        portada: portadaBase64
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