app.controller("RutaControlador", function ($scope, $timeout, CiudadServicio, TipoServicio, RutaServicio, ParadaServicio) {

    // ---- Listas que llegan de la API
    $scope.ciudades = [];
    $scope.tipos = [];
    $scope.rutas = [];
    $scope.paradas = [];

    // ---- Selecciones (null = no hay nada seleccionado)
    $scope.ciudadSeleccionada = null;
    $scope.rutaSeleccionada = null;

    // ---- Objetos de edición (null = formulario oculto)
    $scope.formRuta = null;
    $scope.formParada = null;

    // ---- Variables para el mapa Leaflet
    let miMapa = null;
    let marcadores = [];
    let lineaRuta = null;

    $scope.inicializar = () => {
        CiudadServicio.listar().then(data => {
            $scope.ciudades = data.map(ciudadJson => new Ciudad(ciudadJson));
        });
        TipoServicio.listar().then(data => {
            $scope.tipos = data.map(tipoJson => new Tipo(tipoJson));
        });
    };

    // =====================================================================
    // CIUDADES (maestro)
    // =====================================================================
    $scope.seleccionarCiudad = (ciudad) => {
        $scope.ciudadSeleccionada = ciudad;
        // al cambiar de ciudad se limpia todo lo que dependía de la anterior
        $scope.rutaSeleccionada = null;
        $scope.paradas = [];
        $scope.formRuta = null;
        $scope.formParada = null;
        $scope.cargarRutas();
    };

    // =====================================================================
    // RUTAS (detalle de la ciudad, maestro de las paradas)
    // =====================================================================
    $scope.cargarRutas = () => {
        RutaServicio.listarPorCiudad($scope.ciudadSeleccionada.id).then(data => {
            $scope.rutas = data.map(rutaJson => new Ruta(rutaJson));
        });
    };

    $scope.seleccionarRuta = (ruta) => {
        $scope.rutaSeleccionada = ruta;
        $scope.formParada = null;
        $scope.cargarParadas();
    };

    $scope.nuevaRuta = () => {
        $scope.formRuta = { id: 0, nombre: "", descripcion: "", idTipo: null };
    };

    $scope.editarRuta = (ruta) => {
        $scope.formRuta = {
            id: ruta.id,
            nombre: ruta.nombre,
            descripcion: ruta.descripcion,
            idTipo: ruta.tipo ? ruta.tipo.id : null
        };
    };

    $scope.cancelarRuta = () => {
        $scope.formRuta = null;
    };

    $scope.guardarRuta = () => {
        var f = $scope.formRuta;
        // lo que viaja a la API: la ruta con referencias (solo el id) a su tipo y su ciudad
        var rutaGuardar = {
            id: f.id,
            nombre: f.nombre,
            descripcion: f.descripcion,
            tipo: { id: f.idTipo },
            ciudad: { id: $scope.ciudadSeleccionada.id }
        };

        var peticion = f.id ? RutaServicio.modificar(rutaGuardar) : RutaServicio.agregar(rutaGuardar);
        peticion.then(() => {
            $scope.formRuta = null;
            $scope.cargarRutas();
        }).catch(() => {
            alert("No se pudo guardar la ruta. Verifica que no exista otra ruta con el mismo nombre en esta ciudad.");
        });
    };

    $scope.eliminarRuta = (id) => {
        if (confirm("¿Deseas eliminar esta ruta?")) {
            RutaServicio.eliminar(id).then(respuesta => {
                if (respuesta) {
                    if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === id) {
                        $scope.rutaSeleccionada = null;
                        $scope.paradas = [];
                        $scope.formParada = null;
                    }
                    $scope.cargarRutas();
                } else {
                    alert("No se puede eliminar la ruta. Elimina primero sus paradas.");
                }
            });
        }
    };

    // =====================================================================
    // PARADAS (detalle de la ruta)
    // =====================================================================
    $scope.cargarParadas = () => {
        ParadaServicio.listarPorRuta($scope.rutaSeleccionada.id).then(data => {
            $scope.paradas = data.map(paradaJson => new Parada(paradaJson));
            $scope.actualizarMapa();
        });
    };

    $scope.nuevaParada = () => {
        // sugiere el siguiente número de orden
        var siguiente = $scope.paradas.reduce((max, p) => Math.max(max, p.orden), 0) + 1;
        $scope.formParada = {
            id: 0, orden: siguiente, nombre: "",
            latitud: null, longitud: null, tiempo: null, descripcion: ""
        };
    };

    $scope.editarParada = (parada) => {
        $scope.formParada = angular.copy(parada);
    };

    $scope.cancelarParada = () => {
        $scope.formParada = null;
    };

    $scope.guardarParada = () => {
        var f = $scope.formParada;
        var paradaGuardar = {
            id: f.id,
            nombre: f.nombre,
            orden: f.orden,
            latitud: f.latitud,
            longitud: f.longitud,
            tiempo: f.tiempo,
            descripcion: f.descripcion,
            ruta: { id: $scope.rutaSeleccionada.id }
        };

        var peticion = f.id ? ParadaServicio.modificar(paradaGuardar) : ParadaServicio.agregar(paradaGuardar);
        peticion.then(() => {
            $scope.formParada = null;
            $scope.cargarParadas();
        }).catch(() => {
            alert("No se pudo guardar la parada. Verifica que no exista otra parada con el mismo nombre en esta ruta.");
        });
    };

    $scope.eliminarParada = (id) => {
        if (confirm("¿Deseas eliminar esta parada?")) {
            ParadaServicio.eliminar(id).then(respuesta => {
                if (respuesta) {
                    $scope.cargarParadas();
                } else {
                    alert("No se pudo eliminar la parada.");
                }
            });
        }
    };

    // =====================================================================
    // MAPA DE LA RUTA (Leaflet)
    // =====================================================================
    $scope.actualizarMapa = () => {
        // 1. Usamos $timeout de Angular para esperar a que Angular actualice el ng-show en el DOM
        $timeout(() => {
            const contenedorMapa = document.getElementById('mapa-rutas');
            if (!contenedorMapa) return;

            // 2. Si el mapa no existe, lo creamos por primera vez
            if (!miMapa) {
                miMapa = L.map('mapa-rutas').setView([6.2442, -75.5812], 13);

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors'
                }).addTo(miMapa);
            } else {
                // Si ya existía, limpiamos marcadores y líneas previas
                marcadores.forEach(m => miMapa.removeLayer(m));
                if (lineaRuta) miMapa.removeLayer(lineaRuta);
                marcadores = [];
                lineaRuta = null;
            }

            // Soluciona el mapa en blanco/gris al cambiar de vistas o mostrar el contenedor
            miMapa.invalidateSize();

            // 3. Dibujar paradas ordenadas y trazar la línea de la ruta
            if ($scope.paradas && $scope.paradas.length > 0) {
                const paradasOrdenadas = [...$scope.paradas].sort((a, b) => a.orden - b.orden);
                const coordenadasLinea = [];

                paradasOrdenadas.forEach(parada => {
                    if (parada.latitud != null && parada.longitud != null) {
                        const latLng = [parada.latitud, parada.longitud];
                        coordenadasLinea.push(latLng);

                        const marcador = L.marker(latLng)
                            .addTo(miMapa)
                            .bindPopup(
                                `<b>${parada.orden}. ${parada.nombre}</b><br>` +
                                `${parada.descripcion || ''}<br>` +
                                `<small class="text-muted">Tiempo: ${parada.tiempo || 0} min</small>`
                            );

                        marcadores.push(marcador);
                    }
                });

                if (coordenadasLinea.length > 0) {
                    lineaRuta = L.polyline(coordenadasLinea, { color: '#0d6efd', weight: 4 }).addTo(miMapa);
                    miMapa.fitBounds(lineaRuta.getBounds(), { padding: [35, 35] });
                }
            } else if ($scope.ciudadSeleccionada && $scope.ciudadSeleccionada.latitud != null && $scope.ciudadSeleccionada.longitud != null) {
                // Si la ruta aún no tiene paradas, centrar en la ciudad seleccionada
                miMapa.setView([$scope.ciudadSeleccionada.latitud, $scope.ciudadSeleccionada.longitud], 13);
            }
        }, 100);
    };

    $scope.inicializar();
});