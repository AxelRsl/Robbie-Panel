# LIDDAI Panel

Panel administrativo de **LIDDAI Robot Platform** construido con **Next.js 15** y **React 19**. Este proyecto centraliza la configuración, operación y monitoreo de robots OrionStar desde una interfaz web moderna.

## Arquitectura

```
┌─────────────────────┐       HTTP REST        ┌─────────────────────────┐
│    LIDDAI Panel     │ ◄────────────────────► │     Robot (Android)     │
│    (Next.js Web)    │   http://robot:8080    │     + SQLite/Room       │
└─────────────────────┘                         └─────────────────────────┘
```

> **Sin dependencias externas:** Todos los datos se almacenan **localmente en el robot** usando SQLite. La comunicación es directa vía HTTP REST. No requiere internet ni servicios en la nube.

## Overview

LIDDAI Panel permite administrar distintos módulos del ecosistema del robot:

- **Robot Maps** - Visualización de mapas del sistema OrionStar
- **Robot Persona** - Configuración de personalidad y comportamiento
- **Retail Mode** - Gestión de productos (CRUD)
- **Promotions** - Productos en promoción
- **Tour Guide** - Configuración de recorridos guiados
- **Quality Assurance** - Estado general del robot
- **Knowledge** - Gestión de conocimiento y documentos

## Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS 4
- Lucide React
- **Robot API Client** (`src/lib/robotApi.ts`) - Comunicación HTTP con el robot

## Main Routes

| Route | Purpose |
| --- | --- |
| `/persona` | Configuración de personalidad del robot |
| `/robot-maps` | Mapas del sistema OrionStar |
| `/retail` | Gestión de productos |
| `/promotions` | Productos en promoción |
| `/tour-guide` | Configuración de recorridos |
| `/quality` | Robot Quality Assurance |
| `/knowledge/documents` | Documentos de conocimiento |
| `/knowledge/database` | Base de datos de Q&A |
| `/knowledge/lexicon` | Léxico personalizado |
| `/skills` | Skill Center |
| `/schedule` | Programación de tareas |
| `/home-settings` | Configuración de home screen |

## Robot API (Comunicación directa con el robot)

El panel se comunica directamente con el robot vía HTTP REST. La URL del robot se configura en Settings o localStorage.

### Endpoints del Robot

| Endpoint | Método | Descripción |
| --- | --- | --- |
| `/api/health` | GET | Estado del servidor |
| `/api/products` | GET, POST | Listar/crear productos |
| `/api/products/{id}` | GET, PUT, DELETE | CRUD de producto |
| `/api/robot-maps` | GET | Listar mapas del sistema OrionStar |
| `/api/robot-maps/{id}/image` | GET | Imagen del mapa (JPEG) |
| `/api/persona` | GET, PUT | Configuración de personalidad |
| `/api/config` | GET | Toda la configuración |
| `/api/config/{key}` | GET, PUT, DELETE | Configuración específica |
| `/api/tour-stops` | GET, POST | Paradas del tour |

### Configurar conexión al robot

```typescript
// En src/lib/robotApi.ts
const ROBOT_API_URL = localStorage.getItem("robotApiUrl") || "http://192.168.1.215:8080";
```

### Ejemplo de uso

```typescript
import { getProducts, getRobotPersona, getRobotSystemMaps } from "@/lib/robotApi";

// Obtener productos del robot
const products = await getProducts();

// Obtener configuración de persona
const persona = await getRobotPersona();

// Obtener mapas del sistema
const { maps } = await getRobotSystemMaps();
```

---

## Local Setup

```bash
npm install
npm run dev
```

La aplicación quedará disponible en:

```bash
http://localhost:3000
```

## Project Structure

```text
src/
  app/
  components/
  lib/
```

- `src/app`: rutas y páginas del panel
- `src/components`: layout, header, sidebar y componentes de UI
- `src/lib`: robotApi, hooks y utilidades compartidas

## Conexión al Robot

1. Asegúrate de que el robot esté en la misma red WiFi
2. Obtén la IP del robot (ej: `192.168.1.215`)
3. Configura la URL en Settings o en `localStorage`:
   ```javascript
   localStorage.setItem("robotApiUrl", "http://192.168.1.215:8080");
   ```
4. Recarga la página y verifica la conexión en Robot Maps o Persona

## Notes

- La ruta raíz `/` redirige automáticamente a `/quality`
- Todos los datos se almacenan en SQLite dentro del robot
- No requiere conexión a internet ni servicios en la nube
- El proyecto está preparado para crecer por módulos dentro de `src/app`
