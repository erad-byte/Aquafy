
/* =========================================================
   perfil.js - Muestra los datos de la cuenta que inició sesión
   ========================================================= */

'use strict';

function cargarPerfil() {
    const elemento = (id) => document.getElementById(id);

    try {
        const usuarioActivo = JSON.parse(
            localStorage.getItem('usuarioActivo')
        );

        const usuarios = JSON.parse(
            localStorage.getItem('aquafy_usuarios') || '[]'
        );

        if (!usuarioActivo) {
            throw new Error('No hay una sesión activa. Inicia sesión nuevamente.');
        }

        const usuario = usuarios.find(u =>
            String(u.id) === String(usuarioActivo.id)
        );

        if (!usuario) {
            throw new Error('No se encontró la cuenta activa.');
        }

        // Completa el nombre de usuario si la cuenta todavía no lo tiene.
        if (!usuario.usuario) {
            usuario.usuario = usuario.nombre
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9_]/g, '')
                .slice(0, 20);

            localStorage.setItem('aquafy_usuarios', JSON.stringify(usuarios));
        }

        // Actualiza también la sesión activa.
        localStorage.setItem('usuarioActivo', JSON.stringify(usuario));

        elemento('perfil-titulo').textContent = usuario.nombre || 'Mi perfil';
        elemento('perfil-nombre').textContent = usuario.nombre || '';
        elemento('perfil-usuario').textContent = usuario.usuario || '';
        elemento('perfil-correo').textContent = usuario.correo || '';

        const filaGenero = elemento('perfil-genero-fila');
        const filaBio = elemento('perfil-bio-fila');

        filaGenero.hidden = !usuario.genero;
        elemento('perfil-genero').textContent = usuario.genero || '';

        filaBio.hidden = !usuario.bio;
        elemento('perfil-bio').textContent = usuario.bio || '';

        const contenedorFoto = elemento('perfil-foto');
        contenedorFoto.replaceChildren();

        if (usuario.foto) {
            const imagen = document.createElement('img');
            imagen.src = usuario.foto;
            imagen.alt = 'Foto de perfil de ' + usuario.nombre;
            contenedorFoto.appendChild(imagen);
        } else {
            contenedorFoto.textContent = '♙';
        }

        elemento('perfil-error').hidden = true;

    } catch (error) {
        console.error('Error al cargar el perfil:', error);

        elemento('perfil-error').textContent = error.message;
        elemento('perfil-error').hidden = false;
    }
}

cargarPerfil();
