# CONTEXTO DEL PROYECTO — SWIMTRACK

## 1. ¿Qué es el proyecto?

Estoy desarrollando una aplicación web llamada **SwimTrack**, destinada a gestionar y analizar entrenamientos de natación.

El objetivo es crear una plataforma visual, moderna y funcional que permita organizar entrenamientos, planificar calendarios, registrar sesiones y analizar la evolución deportiva.

No quiero una simple página con un calendario estático. Quiero construir una aplicación completa de seguimiento deportivo, con una experiencia similar a TrainingPeaks, pero adaptada inicialmente a la natación.

## 2. Tecnologías utilizadas

- HTML, CSS y JavaScript.
- Supabase para autenticación y almacenamiento de datos.
- Supabase Auth para registro e inicio de sesión.
- Supabase Database para guardar los datos de cada usuario.
- GitHub para control de versiones.
- Vercel para desplegar la aplicación.
- PWA para poder instalarla como aplicación en ordenador y móvil.

La aplicación está publicada actualmente en:

https://natacion-tracker.vercel.app/

## 3. Estado actual

Actualmente ya funcionan:

- Registro e inicio de sesión.
- Cierre de sesión.
- Persistencia de datos en Supabase.
- Sincronización entre dispositivos.
- Almacenamiento local como apoyo.
- Instalación como PWA.
- Un calendario inicial de 12 semanas.
- Edición de entrenamientos existentes.

La tabla principal de Supabase es `swim_plans`, que guarda el plan de cada usuario en formato JSON.

**IMPORTANTE:** No rompas la autenticación, la sincronización ni la estructura actual de los datos. Antes de modificar cualquier parte relacionada con Supabase, analiza cómo funciona actualmente.

## 4. Estructura y funcionalidades deseadas

La aplicación tendrá cinco secciones principales:

### Inicio
- Resumen de actividad.
- Próximos entrenamientos.
- Estadísticas rápidas.
- Accesos directos.

### Calendario
- Calendario continuo, sin límite de 12 semanas.
- Poder navegar por cualquier fecha.
- Crear entrenamientos desde cero.
- Añadir varios entrenamientos en un mismo día.
- Editar, duplicar y eliminar sesiones.
- Consultar entrenamientos pasados y futuros.
- Diferentes colores según el tipo de entrenamiento.

### Entrenamientos
- Biblioteca de entrenamientos.
- Crear entrenamientos desde cero.
- Guardar entrenamientos como plantillas.
- Editar y reutilizar entrenamientos.
- Organizar los bloques de cada sesión.

### Análisis
- Evolución del rendimiento.
- Estadísticas de entrenamiento.
- Volumen semanal y mensual.
- Gráficas y comparaciones.

### Aplicaciones
- Espacio para integrar herramientas deportivas independientes.
- Una de las primeras será una aplicación de dominadas.

## 5. Diseño

Quiero una interfaz:

- Moderna y visual.
- Colorida, pero sin perder profesionalidad.
- Con una base azul marino.
- Turquesa como color principal de acento.
- Morado, naranja y verde para diferenciar categorías.
- Tarjetas con bordes redondeados.
- Iconos claros.
- Animaciones sutiles.
- Adaptada a ordenador y móvil.

En ordenador quiero un menú lateral y en móvil una navegación inferior.

No quiero una interfaz que parezca una hoja de cálculo.

## 6. Forma de trabajar

Quiero que trabajes como un desarrollador senior que me ayuda a construir el producto.

Reglas importantes:

1. Antes de modificar código, analiza los archivos existentes.
2. No elimines funcionalidades que ya funcionan.
3. No cambies la configuración de Supabase sin explicar primero el motivo.
4. No inventes estructuras de datos sin comprobar las existentes.
5. Evita duplicar código y procura mantener una arquitectura organizada.
6. Comprueba los errores de JavaScript después de cada modificación.
7. Mantén el diseño responsive.
8. Prioriza soluciones mantenibles y escalables.

No quiero que reescribas toda la aplicación en cada cambio. Trabaja sobre la base existente.

## 7. Primera tarea

Primero analiza todo el proyecto y explícame:

- Cómo está organizado.
- Cómo funciona actualmente la autenticación.
- Cómo se guardan y recuperan los entrenamientos.
- Cómo funciona la sincronización con Supabase.
- Qué partes necesitan mejorar para implementar un calendario indefinido.

**No modifiques ningún archivo todavía. Primero quiero un análisis de la arquitectura y una propuesta de próximos pasos.**