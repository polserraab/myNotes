# Notas

| Archivo | Qué contiene |
|---|---|
| index.html | Estructura de las pantallas |
| styles.css | Diseño |
| tema.js | Tema y color de la app (se carga primero) |
| datos.js | Datos guardados y cálculo de notas |
| calculadora.js | Pantalla de notas, deshacer y gestos de las evaluaciones |
| ajustes.js | Colores, selectores de cristal y ajustes |
| asignaturas.js | Lista de asignaturas, cambio de pantalla y simulador |
| examenes.js | Calendario, exámenes y entregas |
| estudio.js | Temporizador y Pomodoro |
| copia.js | Exportar e importar |
| inicio.js | Menú y arranque |
| sw.js | Funcionamiento sin conexión |

- Los archivos .js comparten variables y se cargan en el orden que marca index.html.
- Al publicar cambios, sube el número de CACHE en sw.js. Si añades un archivo, ponlo también en FILES.
