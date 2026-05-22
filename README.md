# 🐳 Entorno Docker con WSL2 — Configuración desde Cero

> Guía técnica completa para construir un entorno controlado basado en contenedores Docker desde Windows usando WSL2 con Ubuntu.

---

## 📋 Descripción del Proyecto

Este proyecto implementa un entorno de desarrollo completo y contenerizado utilizando **Docker** sobre **WSL2 (Windows Subsystem for Linux 2)** con **Ubuntu**. El entorno integra cinco servicios orquestados mediante **Docker Compose**:

| Servicio | Descripción | Puerto |
|---|---|---|
| 🌐 Nginx | Servidor web | 8080 |
| ⚙️ Node.js + Express | Servidor de aplicaciones / API REST | 3000 |
| 🗄️ PostgreSQL | Base de datos relacional | 5432 |
| 🖥️ pgAdmin 4 | Administrador web de PostgreSQL | 5050 |
| 📓 Jupyter Lab | Entorno interactivo de notebooks | 8888 |

---

## 🏗️ Arquitectura del Entorno

```
Windows 11
└── WSL2
    └── Ubuntu 22.04 LTS
        └── Docker Engine
            └── Docker Compose
                ├── nginx         (puerto 8080)
                ├── nodejs        (puerto 3000)
                ├── postgres      (puerto 5432)
                ├── pgadmin       (puerto 5050)
                └── jupyterlab    (puerto 8888)
```

Todos los servicios se comunican a través de una red interna Docker llamada `entorno_net`. Los datos de PostgreSQL y los notebooks de Jupyter se persisten mediante **volúmenes Docker**.

---

## ✅ Requisitos Previos

- Windows 10 (versión 2004 o superior) o Windows 11
- Cuenta de usuario con privilegios de administrador
- Conexión a internet
- Al menos 8 GB de RAM y 20 GB de espacio libre en disco
- Cuenta en [GitHub](https://github.com)

---

## 🚀 Pasos de Instalación

### 1. Instalar WSL2

Abre **PowerShell como Administrador** y ejecuta:

```powershell
wsl --install
```

Este comando instala automáticamente WSL2 y Ubuntu. Reinicia el equipo cuando se solicite.

**Verificar instalación:**
```powershell
wsl --version
wsl --list --verbose
```

Salida esperada:
```
  NAME      STATE           VERSION
* Ubuntu    Running         2
```

---

### 2. Configurar Ubuntu

Al iniciar Ubuntu por primera vez, se pedirá crear un usuario y contraseña. Luego, actualiza los paquetes:

```bash
sudo apt update && sudo apt upgrade -y
```

**Verificar versión de Ubuntu:**
```bash
lsb_release -a
```

---

### 3. Instalar Docker Desktop

1. Descarga [Docker Desktop para Windows](https://www.docker.com/products/docker-desktop/)
2. Durante la instalación, asegúrate de marcar ✅ **"Use WSL 2 instead of Hyper-V"**
3. Al finalizar, ve a **Settings → Resources → WSL Integration** y activa la integración con Ubuntu
4. Aplica y reinicia Docker Desktop

**Verificar instalación desde Ubuntu (WSL):**
```bash
docker --version
docker compose version
```

Salida esperada:
```
Docker version 27.x.x, build xxxxxxx
Docker Compose version v2.x.x
```

---

### 4. Instalar Git

```bash
sudo apt install git -y
git --version
```

Configura tu identidad:
```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu@email.com"
```

---

### 5. Estructura del Proyecto

```
entorno-docker/
├── docker-compose.yml
├── .env
├── nginx/
│   ├── Dockerfile
│   └── html/
│       └── index.html
├── nodejs/
│   ├── Dockerfile
│   ├── package.json
│   └── index.js
├── jupyter/
│   └── Dockerfile
└── README.md
```

Crea la estructura:
```bash
mkdir -p entorno-docker/{nginx/html,nodejs,jupyter}
cd entorno-docker
```

---

### 6. Archivo `.env`

```env
# PostgreSQL
POSTGRES_DB=appdb
POSTGRES_USER=admin
POSTGRES_PASSWORD=admin1234

# pgAdmin
PGADMIN_EMAIL=admin@admin.com
PGADMIN_PASSWORD=admin1234

# Jupyter
JUPYTER_TOKEN=mitoken123
```

---

### 7. Dockerfiles

**nginx/Dockerfile:**
```dockerfile
FROM nginx:alpine
COPY html/index.html /usr/share/nginx/html/index.html
```

**nginx/html/index.html:**
```html
<!DOCTYPE html>
<html>
<head><title>Entorno Docker</title></head>
<body>
  <h1>✅ Nginx funcionando correctamente</h1>
  <p>Entorno Docker con WSL2</p>
</body>
</html>
```

**nodejs/Dockerfile:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

**nodejs/package.json:**
```json
{
  "name": "api-docker",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.0"
  }
}
```

**nodejs/index.js:**
```javascript
const express = require('express');
const { Pool } = require('pg');

const app = express();
const pool = new Pool({
  host: 'postgres',
  database: process.env.POSTGRES_DB || 'appdb',
  user: process.env.POSTGRES_USER || 'admin',
  password: process.env.POSTGRES_PASSWORD || 'admin1234',
  port: 5432,
});

app.get('/', (req, res) => {
  res.json({ mensaje: '✅ API Node.js funcionando', status: 'ok' });
});

app.get('/db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as hora');
    res.json({ db: 'conectada', hora: result.rows[0].hora });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('API corriendo en puerto 3000'));
```

**jupyter/Dockerfile:**
```dockerfile
FROM jupyter/base-notebook:latest
USER root
RUN pip install pandas matplotlib numpy psycopg2-binary
USER $NB_UID
```

---

### 8. Docker Compose

**docker-compose.yml:**
```yaml
version: '3.9'

networks:
  entorno_net:
    driver: bridge

volumes:
  postgres_data:
  jupyter_data:

services:

  nginx:
    build: ./nginx
    container_name: nginx_web
    ports:
      - "8080:80"
    networks:
      - entorno_net
    restart: always

  nodejs:
    build: ./nodejs
    container_name: nodejs_api
    ports:
      - "3000:3000"
    environment:
      - POSTGRES_DB=${POSTGRES_DB}
      - POSTGRES_USER=${POSTGRES_USER}
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
    depends_on:
      - postgres
    networks:
      - entorno_net
    restart: always

  postgres:
    image: postgres:15-alpine
    container_name: postgres_db
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - entorno_net
    restart: always

  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: pgadmin_ui
    environment:
      PGADMIN_DEFAULT_EMAIL: ${PGADMIN_EMAIL}
      PGADMIN_DEFAULT_PASSWORD: ${PGADMIN_PASSWORD}
    ports:
      - "5050:80"
    depends_on:
      - postgres
    networks:
      - entorno_net
    restart: always

  jupyterlab:
    build: ./jupyter
    container_name: jupyter_lab
    environment:
      JUPYTER_TOKEN: ${JUPYTER_TOKEN}
    ports:
      - "8888:8888"
    volumes:
      - jupyter_data:/home/jovyan/work
    networks:
      - entorno_net
    restart: always
```

---

### 9. Levantar el Entorno

```bash
docker compose up -d --build
```

Verificar que todos los contenedores estén corriendo:
```bash
docker ps
```

Salida esperada:
```
CONTAINER ID   IMAGE              STATUS          PORTS
xxxxxxxxxxxx   nginx_web          Up X minutes    0.0.0.0:8080->80/tcp
xxxxxxxxxxxx   nodejs_api         Up X minutes    0.0.0.0:3000->3000/tcp
xxxxxxxxxxxx   postgres_db        Up X minutes    0.0.0.0:5432->5432/tcp
xxxxxxxxxxxx   pgadmin_ui         Up X minutes    0.0.0.0:5050->80/tcp
xxxxxxxxxxxx   jupyter_lab        Up X minutes    0.0.0.0:8888->8888/tcp
```

---

## 📸 Evidencias de Funcionamiento

### Nginx — http://localhost:8080
![Nginx funcionando](capturas/nginx.png)

### API Node.js — http://localhost:3000
![Node.js API](capturas/nodejs.png)

### pgAdmin — http://localhost:5050
![pgAdmin](capturas/pgadmin.png)

### Jupyter Lab — http://localhost:8888
![Jupyter Lab](capturas/jupyter.png)

---

## 🔧 Comandos Utilizados

| Comando | Descripción |
|---|---|
| `docker compose up -d --build` | Construye y levanta todos los servicios en segundo plano |
| `docker compose down` | Detiene y elimina los contenedores |
| `docker ps` | Lista los contenedores en ejecución |
| `docker logs <nombre>` | Muestra los logs de un contenedor |
| `docker exec -it <nombre> sh` | Accede a la terminal de un contenedor |
| `docker network ls` | Lista las redes Docker |
| `docker volume ls` | Lista los volúmenes Docker |
| `docker compose restart <servicio>` | Reinicia un servicio específico |

---

## 🔗 Acceso a los Servicios

| Servicio | URL | Credenciales |
|---|---|---|
| Nginx | http://localhost:8080 | — |
| Node.js API | http://localhost:3000 | — |
| pgAdmin | http://localhost:5050 | admin@admin.com / admin1234 |
| Jupyter Lab | http://localhost:8888 | Token: mitoken123 |
| PostgreSQL | localhost:5432 | admin / admin1234 |

---

## ⚠️ Errores Comunes y Soluciones

**Puerto ya en uso:**
```bash
# Identificar qué proceso usa el puerto
sudo lsof -i :8080
# Cambiar el puerto en docker-compose.yml o detener el proceso
```

**Contenedor no inicia:**
```bash
docker logs nombre_contenedor
# Leer el error y corregir el Dockerfile o docker-compose.yml
```

**Error de permisos en WSL:**
```bash
sudo chmod 666 /var/run/docker.sock
```

**PostgreSQL: conexión rechazada:**
```bash
# Verificar que el contenedor postgres esté healthy
docker inspect postgres_db | grep Status
```

---

## 👥 Integrantes del Grupo

- Jose David Jaramillo— [GitHub](https://github.com/Jose-403)


---

## 📚 Referencias

- [Documentación oficial de Docker](https://docs.docker.com/)
- [WSL2 — Microsoft Docs](https://learn.microsoft.com/es-es/windows/wsl/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [PostgreSQL Docker Hub](https://hub.docker.com/_/postgres)
- [Jupyter Docker Stacks](https://jupyter-docker-stacks.readthedocs.io/)
