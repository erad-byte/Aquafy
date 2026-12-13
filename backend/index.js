const express = require('express');
const path = require('path');
const app = express();

//Middleware para recibir json (limite mayor porque el perfil guarda la foto en base64)
app.use(express.json({ limit: '1mb' }));

//Servir las paginas del proyecto (HTML, CSS, JS e imagenes) que estan en la carpeta de arriba
app.use(express.static(path.join(__dirname, '..')));

/* ------------------------------ DATOS ------------------------------ */

const GENEROS = ['Pop', 'Rock', 'Electrónica', 'Reguetón', 'Indie', 'Otro'];
const SIMBOLOS = ['♫', '♪', '♬'];
const USUARIOS_RESERVADOS = ['admin', 'aquafy', 'root'];
const CORREOS_REGISTRADOS = ['admin@aquafy.com'];

let siguienteId = 9;

//Catalogo de canciones
let canciones = [
    { id: 1, titulo: 'Olas de medianoche', artista: 'Marea Azul', album: 'Rumbo al mar', genero: 'Indie', duracion: 222, portada: 'portada2', simbolo: '♫' },
    { id: 2, titulo: 'Corriente', artista: 'Luna Líquida', album: 'Aguas claras', genero: 'Electrónica', duracion: 245, portada: 'portada4', simbolo: '♪' },
    { id: 3, titulo: 'Atardecer en la bahía', artista: 'Costa Norte', album: 'Horizontes', genero: 'Pop', duracion: 178, portada: 'portada5', simbolo: '♬' },
    { id: 4, titulo: 'Eco de cristal', artista: 'Marea Azul', album: 'Rumbo al mar', genero: 'Indie', duracion: 201, portada: 'portada8', simbolo: '♫' },
    { id: 5, titulo: 'Marejada', artista: 'Delta 9', album: 'Mareas vivas', genero: 'Rock', duracion: 310, portada: 'portada7', simbolo: '♪' },
    { id: 6, titulo: 'Brisa tropical', artista: 'Costa Norte', album: 'Horizontes', genero: 'Pop', duracion: 195, portada: 'portada1', simbolo: '♪' },
    { id: 7, titulo: 'Latidos de neón', artista: 'Luna Líquida', album: 'Aguas claras', genero: 'Electrónica', duracion: 232, portada: 'portada3', simbolo: '♬' },
    { id: 8, titulo: 'Camino de sal', artista: 'Delta 9', album: 'Mareas vivas', genero: 'Rock', duracion: 264, portada: 'portada6', simbolo: '♫' }
];

//Favoritas: solo guardan el id de la cancion y cuando se agrego
const ahora = Date.now();
let favoritos = [
    { cancionId: 1, agregadaEn: ahora - 1000 * 60 },
    { cancionId: 2, agregadaEn: ahora - 1000 * 60 * 2 },
    { cancionId: 3, agregadaEn: ahora - 1000 * 60 * 3 },
    { cancionId: 4, agregadaEn: ahora - 1000 * 60 * 4 },
    { cancionId: 5, agregadaEn: ahora - 1000 * 60 * 5 }
];

//Perfil del usuario
let perfil = {
    nombre: 'Usuario',
    usuario: 'usuario123',
    correo: 'usuario@correo.com',
    genero: '',
    bio: '',
    foto: ''
};

/* ---------------------------- FUNCIONES ---------------------------- */

function responderError(res, estado, mensaje, campo) {
    const cuerpo = { mensaje: mensaje };
    if (campo) cuerpo.campo = campo;
    return res.status(estado).json(cuerpo);
}

//Une la cancion con la fecha en que se agrego a favoritas
function armarFavorita(registro) {
    const cancion = canciones.find(c => c.id === registro.cancionId);
    return { ...cancion, agregadaEn: registro.agregadaEn };
}

//Devuelve { mensaje, campo } si los datos de la cancion no son validos, o null si estan bien
function validarCancion(datos) {
    const titulo = String(datos.titulo || '').trim();
    const artista = String(datos.artista || '').trim();

    if (!titulo) return { mensaje: 'El título de la canción es obligatorio.', campo: 'titulo' };
    if (titulo.length > 100) return { mensaje: 'El título no puede pasar de 100 caracteres.', campo: 'titulo' };
    if (!artista) return { mensaje: 'El artista es obligatorio.', campo: 'artista' };
    if (artista.length > 100) return { mensaje: 'El artista no puede pasar de 100 caracteres.', campo: 'artista' };

    if (datos.album !== undefined && String(datos.album).length > 100) {
        return { mensaje: 'El álbum no puede pasar de 100 caracteres.', campo: 'album' };
    }
    if (datos.genero !== undefined && datos.genero !== '' && !GENEROS.includes(datos.genero)) {
        return { mensaje: 'El género elegido no es válido.', campo: 'genero' };
    }
    if (datos.duracion !== undefined && (!Number.isInteger(datos.duracion) || datos.duracion < 1 || datos.duracion > 7200)) {
        return { mensaje: 'La duración debe ser un número entero de segundos entre 1 y 7200.', campo: 'duracion' };
    }
    return null;
}

/* ------------------------- FAVORITAS (/api/favoritos) ------------------------- */

//READ - Obtener todas las canciones favoritas
app.get('/api/favoritos', (req, res) => {
    res.status(200).json({
        mensaje: 'Lista de canciones favoritas',
        datos: favoritos.map(armarFavorita)
    });
});

//CREATE - Agregar una cancion a favoritas
app.post('/api/favoritos', (req, res) => {
    const datos = req.body || {};
    const id = parseInt(datos.id);

    if (isNaN(id)) {
        return responderError(res, 400, 'Indica el id de la canción que quieres agregar a favoritas.', 'id');
    }

    const cancion = canciones.find(c => c.id === id);

    if (!cancion) {
        return responderError(res, 404, 'Canción no encontrada');
    }

    if (favoritos.some(f => f.cancionId === id)) {
        return responderError(res, 409, 'Esa canción ya está en tus favoritas.');
    }

    const registro = {
        cancionId: id,
        agregadaEn: typeof datos.agregadaEn === 'number' ? datos.agregadaEn : Date.now()
    };

    favoritos.push(registro);

    res.status(201).json({
        mensaje: 'Canción agregada a favoritas',
        datos: armarFavorita(registro)
    });
});

//DELETE - Quitar una cancion de favoritas
app.delete('/api/favoritos/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const indice = favoritos.findIndex(f => f.cancionId === id);

    if (indice === -1) {
        return responderError(res, 404, 'Esa canción ya no está en tus favoritas.');
    }

    favoritos.splice(indice, 1);

    res.status(200).json({
        mensaje: 'Canción quitada de favoritas'
    });
});

/* ------------------------- CANCIONES (/api/canciones) ------------------------- */

//READ - Obtener todas las canciones
app.get('/api/canciones', (req, res) => {
    res.status(200).json({
        mensaje: 'Lista de canciones',
        datos: canciones
    });
});

//READ - Obtener una cancion por ID
app.get('/api/canciones/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const cancion = canciones.find(c => c.id === id);

    if (!cancion) {
        return responderError(res, 404, 'Canción no encontrada');
    }

    res.status(200).json(cancion);
});

//CREATE - Agregar una cancion
app.post('/api/canciones', (req, res) => {
    const datos = req.body || {};
    const error = validarCancion(datos);

    if (error) {
        return responderError(res, 400, error.mensaje, error.campo);
    }

    const tieneImagen = typeof datos.portada === 'string' &&
        (datos.portada.startsWith('data:image/') || datos.portada.startsWith('http'));

    const nuevaCancion = {
        id: siguienteId++,
        titulo: String(datos.titulo).trim(),
        artista: String(datos.artista).trim(),
        album: String(datos.album || '').trim(),
        genero: datos.genero || '',
        duracion: datos.duracion || 180,
        portada: tieneImagen ? datos.portada : 'portada' + ((siguienteId % 8) + 1),
        simbolo: tieneImagen ? '' : SIMBOLOS[siguienteId % SIMBOLOS.length]
    };

    canciones.push(nuevaCancion);

    res.status(201).json({
        mensaje: 'Canción agregada correctamente',
        datos: nuevaCancion
    });
});

//UPDATE - Modificar una cancion
app.put('/api/canciones/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const cancion = canciones.find(c => c.id === id);

    if (!cancion) {
        return responderError(res, 404, 'Canción no encontrada');
    }

    const datos = req.body || {};
    const error = validarCancion(datos);

    if (error) {
        return responderError(res, 400, error.mensaje, error.campo);
    }

    cancion.titulo = String(datos.titulo).trim();
    cancion.artista = String(datos.artista).trim();
    cancion.album = String(datos.album || '').trim();
    cancion.genero = datos.genero || '';
    cancion.duracion = datos.duracion || cancion.duracion;

    res.status(200).json({
        mensaje: 'Canción actualizada correctamente',
        datos: cancion
    });
});

//DELETE - Eliminar una cancion
app.delete('/api/canciones/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const indice = canciones.findIndex(c => c.id === id);

    if (indice === -1) {
        return responderError(res, 404, 'Canción no encontrada');
    }

    canciones.splice(indice, 1);

    //Si estaba en favoritas, tambien se quita de ahi
    favoritos = favoritos.filter(f => f.cancionId !== id);

    res.status(200).json({
        mensaje: 'Canción eliminada correctamente'
    });
});

/* --------------------------- PERFIL (/api/perfil) --------------------------- */

//READ - Obtener el perfil del usuario
app.get('/api/perfil', (req, res) => {
    res.status(200).json(perfil);
});

//UPDATE - Modificar el perfil del usuario
app.put('/api/perfil', (req, res) => {
    const datos = req.body || {};
    const nombre = String(datos.nombre || '').trim();
    const usuario = String(datos.usuario || '').trim();
    const correo = String(datos.correo || '').trim().toLowerCase();
    const bio = String(datos.bio || '').trim();

    if (nombre.length < 3) {
        return responderError(res, 400, 'El nombre debe tener al menos 3 caracteres.', 'nombre');
    }

    if (!/^[A-Za-z0-9_]{3,20}$/.test(usuario)) {
        return responderError(res, 400, 'El nombre de usuario no es válido.', 'usuario');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
        return responderError(res, 400, 'El correo no es válido.', 'correo');
    }

    if (datos.genero && !GENEROS.includes(datos.genero)) {
        return responderError(res, 400, 'El género elegido no es válido.', 'genero');
    }

    if (bio.length > 160) {
        return responderError(res, 400, 'La biografía admite máximo 160 caracteres.', 'bio');
    }

    if (datos.password !== undefined && String(datos.password).length < 8) {
        return responderError(res, 400, 'La contraseña debe tener al menos 8 caracteres.', 'password_nueva');
    }

    if (USUARIOS_RESERVADOS.includes(usuario.toLowerCase())) {
        return responderError(res, 409, 'Ese nombre de usuario ya está en uso. Prueba con otro.', 'usuario');
    }

    if (CORREOS_REGISTRADOS.includes(correo)) {
        return responderError(res, 409, 'Ese correo ya está registrado en otra cuenta.', 'correo');
    }

    perfil.nombre = nombre;
    perfil.usuario = usuario;
    perfil.correo = correo;
    perfil.genero = datos.genero || '';
    perfil.bio = bio;
    perfil.foto = datos.foto || '';

    res.status(200).json({
        mensaje: 'Perfil actualizado correctamente',
        datos: perfil
    });
});

/* -------------------------- ERRORES GENERALES -------------------------- */

//Cualquier ruta /api que no exista
app.use('/api', (req, res) => {
    responderError(res, 404, 'Ruta no encontrada');
});

//JSON mal formado, cuerpo demasiado grande u otros errores
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return responderError(res, 400, 'El JSON enviado no es válido.');
    }
    if (err.type === 'entity.too.large') {
        return responderError(res, 413, 'Los datos enviados son demasiado grandes.');
    }
    console.error(err);
    responderError(res, 500, 'Error interno del servidor');
});

//Iniciar servidor
app.listen(3000, () => {
    console.log('Servidor Corriendo en http://localhost:3000');
});
