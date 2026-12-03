# Lotería Pepe el Toro — Web App V1.0

Aplicación estática para DJ con tres sorteos sin repetición, salida de video separada y único loop de ganadores.

## Recursos pendientes de subir
- Las 54 cartas PNG aprobadas deben renombrarse como cartas/01.png hasta cartas/54.png.
- El video original debe colocarse como visuales/LOOP GANADORES.mp4.
- Hasta entonces el sistema muestra cartas tipográficas provisionales y fondo verde de respaldo.

## Uso
Abre index.html mediante GitHub Pages o servidor web; haz clic en Abrir pantalla LED y pasa esa ventana al segundo monitor; actívala a pantalla completa. En cada ronda pulsa Iniciar sorteo y después Detener y revelar. Las cartas ganadoras de las rondas anteriores se conservan. Celebra al completar las tres y reinicia desde el panel.

La introducción es independiente y se reproduce desde VirtualDJ. No hay servidor ni sincronización entre diferentes computadoras. BroadcastChannel y localStorage operan únicamente entre ventanas del mismo origen.

## Publicar
Una vez revisada e integrada la rama de desarrollo, configura GitHub → Settings → Pages → Deploy from a branch → main / (root). En un repositorio público, los recursos que subas serán públicos. Comprueba los permisos de publicación de imágenes y video.

Para pruebas locales se requiere un servidor HTTP (por ejemplo python -m http.server 8000).