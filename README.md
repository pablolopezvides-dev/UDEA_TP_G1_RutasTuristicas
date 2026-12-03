# Rutas Turísticas — Evaluación 5 Final

**Técnicas de Programación — Universidad de Antioquia, Facultad de Ingeniería**

Aplicación web *fullstack* para gestionar rutas de transporte turístico alrededor del mundo. Consta de una **API RESTful** (Spring Boot + JPA + PostgreSQL) y de un **cliente web** (HTML, Bootstrap y AngularJS) que la consume y muestra cada ruta en un mapa (Leaflet).

---

## Contenido del repositorio

```
├── DDL_RutasTuristicas.sql                 Crea la base de datos y las tablas
├── DML_RutasTuristicas.sql                 Carga los datos de ejemplo
├── UDEA_TP_G1_ApiRutasTuristicas-main/     API REST (Spring Boot, Maven)
│   └── src/main/java/rutasturisticas/api/
│       ├── dominio/entidades/              Tipo, Pais, Ciudad, Ruta, Parada
│       ├── infraestructura/repositorios/   Acceso a datos (Spring Data JPA)
│       ├── aplicacion/servicios/           Lógica de aplicación
│       └── presentacion/                   Controladores REST y configuración de Swagger
└── cliente-rutas/                          Cliente web
    ├── index.html
    └── js/
        ├── app.js                          Módulo de AngularJS
        ├── modelos/                        Tipo, Pais, Ciudad, Ruta, Parada
        ├── servicios/                      Llamadas a la API con $http
        └── controladores/                  ruta.controlador.js (estado de la pantalla y mapa)
```

## Tecnologías

| Parte | Tecnología |
|---|---|
| API | Java, Spring Boot, Spring Data JPA, Maven, Swagger (springdoc) |
| Base de datos | PostgreSQL |
| Cliente | HTML, CSS (Bootstrap 5.3.3 e íconos de Bootstrap), AngularJS 1.8.2 |
| Mapa | Leaflet 1.9.4 con teselas de OpenStreetMap |

> El cliente carga Bootstrap, AngularJS y Leaflet desde internet (CDN), por lo que se necesita conexión para verlo.

## Modelo de datos

```
Tipo (Id, Nombre)                          1 ─── N  Ruta
Pais (Id, Nombre, CodigoAlfa2)             1 ─── N  Ciudad
Ciudad (Id, Nombre, IdPais, Longitud, Latitud)      1 ─── N  Ruta
Ruta (Id, Nombre, IdTipo, IdCiudad, Descripcion)    1 ─── N  Parada
Parada (Id, Nombre, Orden, IdRuta, Longitud, Latitud, Tiempo, Descripcion)
```

## Requisitos

- JDK 21 o superior
- PostgreSQL y pgAdmin
- VS Code (o IntelliJ IDEA) para abrir la API y el cliente
- Extensión **Live Server** de VS Code (para abrir el cliente)
- Navegador con acceso a internet

## Instalación y ejecución

Sigue los pasos **en este orden**: base de datos → API → cliente.

### 1. Base de datos (pgAdmin)

1. Abre el *Query Tool* sobre la base `postgres` y ejecuta **solo** la primera instrucción de `DDL_RutasTuristicas.sql`:
   ```sql
   CREATE DATABASE RutasTuristicas;
   ```
2. Haz clic derecho sobre la base `rutasturisticas` → **Query Tool** (así quedas conectado a la base nueva).
3. Ejecuta el resto de `DDL_RutasTuristicas.sql` (sin la línea de `CREATE DATABASE`). Esto crea las cinco tablas.
4. Ejecuta `DML_RutasTuristicas.sql` para cargar los datos de ejemplo (países, ciudades, tipos, rutas y paradas).
5. Comprueba que los datos se cargaron:
   ```sql
   SELECT * FROM ciudad;
   ```

### 2. API (Spring Boot)

1. Abre la carpeta `UDEA_TP_G1_ApiRutasTuristicas-main` en VS Code o IntelliJ y espera a que Maven descargue las dependencias.
2. Revisa `src/main/resources/application.properties` y ajusta el usuario, la clave y el puerto de tu PostgreSQL si son distintos.
3. Ejecuta `ApiApplication.java`, o desde una terminal en esa carpeta:
   ```bash
   ./mvnw spring-boot:run        # Mac / Linux
   .\mvnw.cmd spring-boot:run    # Windows
   ```
4. La API queda en `http://localhost:8080`. Déjala corriendo mientras uses el cliente.
5. Documentación y pruebas de los endpoints (Swagger): <http://localhost:8080/swagger-ui/index.html>

### 3. Cliente web

1. Abre la carpeta `cliente-rutas` en VS Code.
2. Clic derecho sobre `index.html` → **Open with Live Server**.

## Funcionalidades del cliente

1. **Listar ciudades** y seleccionar una.
2. **Listar las rutas** de la ciudad seleccionada.
3. **Agregar, modificar y eliminar rutas** de la ciudad seleccionada.
4. Al seleccionar una ruta, **listar sus paradas ordenadas por el campo `orden`**.
5. **Agregar, modificar y eliminar paradas** de la ruta seleccionada.
6. **Mapa de la ruta:** un marcador por cada parada, unidos con una línea en el orden del recorrido. El mapa se actualiza al agregar, modificar o eliminar paradas.

## Endpoints de la API

Todos los recursos manejan `GET`, `POST`, `PUT` y `DELETE`.

| Recurso | Endpoints |
|---|---|
| Tipo | `/api/tipos/` y `/api/tipos/{id}` |
| País | `/api/paises/` y `/api/paises/{id}` |
| Ciudad | `/api/ciudades/` y `/api/ciudades/{id}` |
| Ruta | `/api/rutas/` y `/api/rutas/{id}`; además `GET /api/rutas/ciudad/{idCiudad}` |
| Parada | `/api/paradas/` y `/api/paradas/{id}`; además `GET /api/paradas/ruta/{idRuta}` |

En cada recurso: `GET /` lista, `POST /` crea, `PUT /` modifica, `GET /{id}` consulta y `DELETE /{id}` elimina.

## Notas

- La API y los scripts SQL (`DDL` y `DML`) fueron suministrados por el curso. El cliente web fue desarrollado para esta evaluación, siguiendo la estructura vista en clase (modelos, servicios y controladores).
- Una ruta que todavía tiene paradas no puede eliminarse: primero hay que eliminar sus paradas.
- La base de datos no permite repetir el nombre de una ruta dentro de la misma ciudad, ni el de una parada dentro de la misma ruta. El cliente muestra un aviso si el guardado falla.
- El script `DML` incluye una ruta de Londres que no se carga, porque Londres no está en el listado de ciudades. No genera ningún error.
