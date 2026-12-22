# Para Nani — un ramo que no se marchita

Mini experiencia web hecha a mano (y en código): un ramo de tulipanes morados pixelados que se arma solo, mensajes que aparecen al bajar, dos momentos musicales y un cierre con la pregunta y un botón que revela la respuesta.

Es un sitio estático sin build: HTML, CSS y JavaScript puro. No necesita servidor especial ni conexión a internet para funcionar (todo está incluido en el proyecto).

## Cómo verlo en local

```bash
cd Proyectos/ramo-para-nani
python3 serve.py
# abrir http://127.0.0.1:8123
```

`serve.py` es un servidor local diminuto (sin dependencias) que soporta peticiones `Range`, necesarias para que la barra de progreso de *Estrella* funcione. Si usas `python3 -m http.server`, la página se ve igual, pero avanzar/retroceder en la canción puede fallar en local (en un hosting real no pasa).

En el celular, estando en la misma red Wi-Fi:

```bash
python3 serve.py 8123 0.0.0.0
# abrir http://<tu-ip-local>:8123
```

> Nota: hay que abrirlo con un servidor. Abrir `index.html` con doble clic (`file://`) puede impedir que el navegador cargue las fuentes y reproduzca el audio.

## Cómo editar los mensajes

Todo el texto editable vive en **`js/content.js`**:

- `messages`: los mensajes que aparecen al hacer scroll (puedes añadir o quitar; la numeración se ajusta sola).
- `estrella.text`: el texto que va justo antes del reproductor de *Estrella*. Usa `\n` para separar líneas; la última línea se muestra destacada en cursiva.
- `final`: el cierre (`kicker`, `title`, `button`, `cardLabel`, `card` y `foot`). El ramo termina con **“Tengo algo que preguntarte...”** y un botón **“¿Qué es?”**; al pulsarlo aparece una tarjeta con **“Mejor te lo digo en persona.”** y caen unos pétalos morados.
- En cualquier texto, `*palabra*` se convierte en cursiva destacada.

No hace falta tocar `index.html`, `css/styles.css` ni el resto de archivos para cambiar los mensajes.

## Música

- **Intro**: *You're So Dark* — Arctic Monkeys. Es el preview oficial de 30 s convertido en un loop continuo de ~27 s (`assets/audio/youre-so-dark-loop.mp3`; el preview original queda en `assets/audio/youre-so-dark-preview.mp3` por si quieres rehacer el loop). Empieza al pulsar **“Abrir mi ramo”** y se controla con la píldora flotante de arriba a la derecha.
- **Estrella**: *Oblivion's Mighty Trash & Tuny D* (`assets/audio/estrella.mp3`), con reproductor propio (play/pausa, barra de progreso) y botón **“Abrir en Spotify”**.
- Reglas de convivencia: al reproducir *Estrella* se pausa la intro; al reanudar la intro se pausa *Estrella*; al abrir Spotify se pausa la intro; cuando *Estrella* termina, la intro sigue en pausa. Si la pestaña se oculta, ambas se pausan.

## Estructura

```
index.html            Estructura y textos fijos de la interfaz
serve.py              Servidor local con soporte de Range (solo para previsualizar)
css/styles.css        Estilos (mobile-first, fuentes locales, movimiento reducido)
js/content.js         ✏️ Textos editables
js/bouquet.js         Motor del ramo en Canvas 2D (mosaico pixelado)
js/app.js             Scroll, música, reproductor y cierre
assets/audio/         Loop de intro y canción Estrella
assets/fonts/         Cormorant Garamond + JetBrains Mono (WOFF2, autoalojadas)
assets/img/           Portada de Estrella
assets/vendor/        GSAP 3.13 + ScrollTrigger (locales)
```

## Detalles técnicos

- El ramo se dibuja en un lienzo pequeño (unos 72–118 px de lado) con papel morado oscuro, tallos, hojas, 14 tulipanes morados en forma de copa, flores silvestres lilas, listón morado y pétalos; luego se amplía como mosaico pixelado, sin texto ni texturas encima. Todo procedural, sin imágenes ni modelos 3D.
- Paleta morada y negra (los colores favoritos de Nani), con detalles lila. En el cierre, el botón **“¿Qué es?”** muestra la tarjeta con la respuesta y hace caer unos pétalos morados suaves.
- El fondo (resplandores, haces de luz, viñeta) se pinta una vez y se reutiliza.
- Respeta `prefers-reduced-motion`: sin animación de armado, sin pétalos en movimiento, sin pétalos de cierre y sin reveals animados; la tarjeta aparece directamente.
- `index.html` incluye `noindex, nofollow` para que no aparezca en buscadores.

## Cómo publicarlo como enlace privado

Cualquier hosting estático sirve. Tres opciones sencillas:

1. **Netlify Drop** (sin cuenta o con cuenta gratuita): entra a <https://app.netlify.com/drop>, arrastra la carpeta `ramo-para-nani` completa y obtén una URL tipo `https://algo-random.netlify.app`. La URL aleatoria ya es difícil de adivinar; con cuenta puedes protegerla con contraseña o restringir acceso.
2. **Cloudflare Pages** (gratis): sube la carpeta como “Direct Upload”. Puedes usar Cloudflare Access para pedir un correo antes de entrar.
3. **GitHub Pages** (con repo privado y plan que lo permita) o **Vercel**: sube el contenido de la carpeta como sitio estático.

Todo lo que hay en la carpeta es lo que se publica (no hay dependencias que instalar ni paso de build). Puedes subir la carpeta tal cual; `README.md` y `serve.py` son opcionales en producción.

Para que el enlace sea realmente privado, lo mejor es combinar una URL no adivinable con protección por contraseña/acceso del hosting (Netlify o Cloudflare Access).

## Créditos

- *Estrella* — Oblivion's Mighty Trash & Tuny D. Audio y portada usados solo para este regalo personal.
- *You're So Dark* — Arctic Monkeys (preview oficial de 30 s).
- Tipografías: Cormorant Garamond y JetBrains Mono (Google Fonts, licencia SIL Open Font License).
- Animación de scroll: GSAP + ScrollTrigger (licencia estándar de GSAP, incluida localmente).
