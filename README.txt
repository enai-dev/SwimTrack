CALENDARIO DE NATACIÓN - INSTALACIÓN

1) Crea un proyecto gratuito en https://supabase.com/
2) En Supabase abre SQL Editor, crea una consulta nueva, pega el contenido de supabase-setup.sql y ejecútala.
3) En Project Settings > API (o Data API), copia Project URL y la clave publicable (o anon legacy).
4) Abre index.html y sustituye los dos valores PEGA_AQUI...:
   SUPABASE_URL = "https://TU-PROYECTO.supabase.co"
   SUPABASE_ANON_KEY = "tu_clave_publicable"
   Nunca pegues una service_role/secret key en el HTML.
5) Sube todos los archivos de esta carpeta a un repositorio GitHub.
6) En https://vercel.com/ importa ese repositorio y pulsa Deploy. No hace falta configurar build command ni output directory.
7) Abre la URL de Vercel, crea tu cuenta y confirma el correo si Supabase te lo pide. Usa el mismo usuario en móvil y ordenador.

NOTAS
- Los cambios se guardan también en el almacenamiento local del navegador. La nube sincroniza cuando hay sesión e internet.
- La primera vez que se usa en otro dispositivo, inicia sesión para descargar el plan.
- Para PWA, abre la web publicada y usa “Añadir a pantalla de inicio” en el móvil o “Instalar” en Chrome/Edge.
- Si la confirmación de correo no vuelve a la web, configura Authentication > URL Configuration en Supabase con la URL de Vercel.
- Para activar cambios en directo entre dispositivos, revisa Database > Publications y habilita Realtime para public.swim_plans.
