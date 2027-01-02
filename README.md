# Visor DICOM

Prototipo de visor de radiografías y TAC en formato DICOM que funciona en el navegador, en móvil y en ordenador. Los archivos se leen en el propio dispositivo: no se suben a ningún servidor.

> **No apto para diagnóstico ni para planificar cirugías.** Es un prototipo, no un producto sanitario.

## Uso

No hay que compilar ni instalar nada. Sirve la carpeta y abre `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

Al arrancar abre una TAC de cadera de ejemplo en 3D, en el apartado **Prótesis**. Solo se carga si la carpeta se sirve por HTTP; si se abre `index.html` directamente, el visor empieza vacío.

Al pulsar **Prótesis** o **Fracturas** se abre una pantalla para cargar la radiografía. En Prótesis se elige antes **Cadera** o **Rodilla**; Fracturas no tiene subgrupos. Desde ahí también se puede seguir con la imagen abierta o usar la TAC de ejemplo. Con **Abrir** se cargan archivos sueltos o un ZIP. En ordenador también se puede abrir una carpeta o arrastrar los archivos.

### Versión

El número aparece junto al título. Al publicar un cambio hay que subirlo en `index.html`: en la cabecera y en el `?v=` de los seis scripts, que obliga al navegador a descargar los nuevos en vez de usar los que tenía guardados.

En pantallas anchas, los datos y las herramientas van en una columna lateral, que se cambia de lado con el botón de las flechas.

## Funciones

- Radiografías en JPG o PNG, con calibración y regla en milímetros.
- Paso de cortes, reproducción, zoom, giro, espejo e inversión.
- Ventana manual y predefinida (pulmón, hueso, cerebro, hígado…).
- Vista 3D (WebGL2) junto a los planos axial, coronal y sagital, con cruz sincronizada. Funciona con cualquier TAC de al menos 8 cortes.
- Dos bloques de herramientas, **Prótesis** y **Fracturas**, cada uno con sus piezas y comprobaciones. Las piezas se ven en 3D y en los tres planos de una TAC. En radiografía están la prótesis de rodilla y, para fracturas, la calibración y las medidas.
- Medidas: distancia, ángulo entre dos líneas, región (media, desviación, mínimo, máximo y área) y valor del punto.
- Etiquetas DICOM con buscador, y opción de ocultar los datos del paciente en pantalla.

### Controles en ordenador

| Acción | Control |
| --- | --- |
| Pasar cortes | Rueda o flechas (RePág y AvPág, de 10 en 10) |
| Zoom | Ctrl + rueda |
| Ventana | Arrastrar con el botón derecho |
| Mover | Arrastrar con el botón central |
| Reproducir o pausar | Espacio |
| Invertir | `i` |
| Borrar la última medida | Supr |

### Radiografías en JPG o PNG

Se abren como los DICOM, con **Abrir** o arrastrándolas, y se muestran en grises. Un JPG no trae una escala fiable, así que las distancias salen en píxeles hasta calibrarlo:

1. Pulsa **Calibrar** y traza una línea sobre algo de medida conocida: el diámetro de una bola de calibración o de la cabeza de una prótesis, por ejemplo.
2. Escribe su medida real en milímetros.

Aparece entonces una regla sobre la imagen y las medidas pasan a milímetros. Los extremos de la línea se pueden arrastrar para afinar, y al borrarla la imagen vuelve a quedar sin calibrar. La escala solo es válida para lo que estaba a la misma altura que la referencia. Hay una sola escala por imagen: si reúne varias proyecciones, hay que calibrar de nuevo al pasar de una a otra. La calibración no se guarda al cerrar la página.

Si se abre una carpeta o un ZIP que contiene DICOM, sus JPG y PNG se omiten, porque suelen ser logotipos o miniaturas.

### Fracturas

Piezas: tornillo canulado, tornillo cortical, aguja guía, tornillo-placa de 135°, placa recta de 3 a 8 orificios y clavo cefalomedular.

1. **Reducir.** La cadera de ejemplo lleva una fractura simulada en el fémur derecho, de cuello o pertrocantérea. El fragmento azul se mueve con los círculos «Mover» y «Girar», o con tracción y rotación paso a paso. Se considera reducida con 2 mm o menos y 5° o menos.
2. **Fijar.** El visor comprueba:
   - Canulado: si cruza la fractura y si la rosca queda entera al otro lado, condición para que comprima.
   - Placa de 135° y clavo: distancia punta-ápice, con aviso por encima de 25 mm. Se mide sobre la TAC, sin corregir magnificación.
   - Placa recta: cuántos tornillos cogen las dos corticales.

### Prótesis

Piezas: vástago, cotilo y cabeza parcial. Se colocan solas en la cadera más cercana.

- **Corte:** altura del corte del cuello femoral. Los planos muestran siempre la TAC original.
- **Movilidad:** flexión, extensión, abducción y rotación interna hasta que el cuello del vástago toca el cotilo. No considera choques de hueso ni partes blandas.
- Vástago: cambio en la longitud de la pierna y en el desplazamiento lateral, y aviso si se sale del fémur.
- Cotilo: inclinación, anteversión (avisa fuera de 30-50° y 5-25°) y cobertura ósea.
- Cabeza parcial: comparación con el diámetro de la cabeza original.

### Prótesis de rodilla

Trabaja sobre una radiografía AP de las dos rodillas en carga (DICOM, JPG o PNG). Se entra por **Prótesis > Rodilla**.

1. **Escala.** Si la imagen no la trae, se traza sobre una referencia conocida. Sin referencia se suponen 80 mm entre epicóndilos: los ángulos apenas cambian, pero los milímetros son orientativos.
2. **Puntos.** El visor los pide de uno en uno, 11 por rodilla como mucho, y va mostrando los ángulos que ya puede calcular. Los puntos se pueden arrastrar. Una lupa enseña lo que tapa el dedo.
3. **Cortes.** Al terminar se elige la alineación y se ajustan los ángulos y los grosores.

Cómo se calcula:

- **Eje mecánico del fémur en AP de rodillas (placa corta):** del centro de la interlínea al punto de la cortical medial situado a 13 cm, en línea recta, del epicóndilo medial. Es una estimación: en una placa corta no se ve la cadera.
- **Telemetría (placa larga, con cadera y tobillo):** el eje del fémur va al centro de la cabeza (círculo por tres puntos del contorno) y el de la tibia, al centro del tobillo. No hacen falta el punto a 13 cm ni la diáfisis tibial. El visor propone telemetría o AP de rodillas: con escala, telemetría si la imagen mide más de 65 cm de alto; sin escala, por su forma, y lo revisa al calibrar. No reconoce los huesos, así que una placa grande que corte la cadera o el tobillo hay que pasarla a AP de rodillas a mano. Lo elegido a mano se respeta.
- **Guía fija a 5°:** en vez de medir o estimar el eje mecánico del fémur, lo supone a 5° del eje del canal (se puede cambiar). Si además está el eje calculado, enseña qué HKA quedaría si el bueno fuera ese.
- **Centros de la diáfisis:** basta un toque dentro del hueso. El visor busca a cada lado, en perpendicular al eje, dónde cae el brillo al salir de la cortical, y se coloca en medio. Marca las corticales encontradas. Si no las distingue lo avisa y deja el punto donde se ha tocado. Al arrastrarlo se queda donde se suelte.
- **Eje de la tibia:** une dos centros de la diáfisis. Se toma como eje mecánico porque el tobillo tampoco se ve.
- **Eje anatómico del fémur:** une dos centros de la diáfisis. Se puede omitir, y entonces no hay aLDFA ni ángulo de la guía.
- **Medidas:** HKA (menos de 180° es varo), LDFA, MPTA, aLDFA, ángulo entre los ejes del fémur, JLCA, HKA aritmético (180 + MPTA − LDFA), JLO (MPTA + LDFA) y [CPAK](https://pmc.ncbi.nlm.nih.gov/articles/PMC7954147) (límites ±2° y 177-183°).

| Alineación | Fémur (LDFA) | Tibia (MPTA) |
| --- | --- | --- |
| Mecánica | 90° | 90° |
| Anatómica | 87° | 87° |
| Mecánica ajustada | El que deja el HKA entre 177° y 183° | 90° |
| Cinemática restringida | El suyo, entre 85° y 95° | El suyo, entre 85° y 95°, y HKA entre 177° y 183° |
| Cinemática | El suyo | El suyo |

Si la restringida se sale de los límites del HKA, corrige primero la tibia y después el fémur. Los límites varían entre autores. El corte del fémur empieza en 9 mm, medidos en el lado donde más se corta. El de la tibia, en 2 mm desde el platillo afecto: el medial si el HKA es varo y el lateral si es valgo. Se cuentan desde los puntos marcados, sin descontar cartílago.

Un velo rojo claro marca el hueso que se quita, entre la línea de corte y la que une los dos puntos de cada hueso. Se alarga por fuera de los puntos: en el fémur hasta los epicóndilos marcados (16 mm si no lo están) y en la tibia 13 mm. Es orientativo y no cambia ningún cálculo.

**Ver corregida** enseña la rodilla antes y después: sin el hueso resecado, con los cortes paralelos y un dibujo esquemático de la prótesis en el hueco. Calcula además:

- **Rotación externa del fémur:** los mismos grados que el varo corregido en el corte tibial (MPTA planeado − MPTA), desde el eje condíleo posterior. Supone cóndilos posteriores sin desgaste y ligamentos equilibrados; la AP no enseña la rotación. No se calcula si el corte tibial va hacia varo.
- **Espacio en extensión:** diferencia entre el hueso quitado en medial y en lateral. No cuenta la laxitud ni el desgaste.

### Manejo de las piezas

- Arrastra una pieza desde la barra inferior hasta el hueso, o tócala para colocarla sin arrastrar.
- Arrastra el cuerpo para moverla, o los círculos de los extremos para inclinarla. También se puede hacer en los planos.
- En los planos, el color sólido es la parte de la pieza que corta ese plano y el tenue es su proyección.
- **Material** muestra la lista de lo colocado en cada bloque.

En tus propios estudios se pueden colocar las piezas, pero no hay reducción ni comprobaciones sobre el hueso, porque los huesos no vienen segmentados.

Las medidas de las piezas son genéricas y no corresponden a ningún fabricante.

## Formatos

| Sintaxis de transferencia | Decodificador |
| --- | --- |
| Sin comprimir, deflate, RLE | Propio |
| JPEG de 8 bits | El del navegador |
| JPEG de 12 bits | `@cornerstonejs/codec-libjpeg-turbo-12bit` |
| JPEG sin pérdida | `jpeg-lossless-decoder-js` |
| JPEG-LS | `@cornerstonejs/codec-charls` |
| JPEG 2000 | `@cornerstonejs/codec-openjpeg` |

Además de DICOM, abre JPG y PNG sueltos con el decodificador del navegador. Por encima de 16 megapíxeles se reducen.

Los cuatro últimos códecs de la tabla se descargan de jsDelivr solo cuando un archivo los necesita, así que hace falta conexión en ese momento.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `index.html` | Interfaz y estilos |
| `dicom.js` | Lectura de cabeceras, series, ZIP y decodificación de píxeles |
| `app.js` | Visualización, gestos, medidas y tres planos |
| `tresd.js` | Representación 3D del volumen |
| `piezas.js` | Geometría de tornillos, aguja, placa y prótesis |
| `rodilla.js` | Puntos, ángulos y cortes de la prótesis de rodilla |
| `cadera.js`, `cadera.png` | TAC de cadera de ejemplo |

## Límites conocidos

- Las medidas y las piezas no se guardan al cerrar la página.
- En radiografías sin calibrar, las distancias son sobre el detector y no corrigen la magnificación.
- Los tres planos no corrigen la inclinación del gantry ni los cortes con separación irregular. El visor avisa cuando ocurre.
- Algunas imágenes JPEG en color sin marcador de espacio de color pueden verse con los colores alterados.

## Datos de ejemplo

`cadera.png` procede del sujeto s1397 del [conjunto de datos TotalSegmentator v2.0.1](https://zenodo.org/records/10047292), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Se ha recortado a la pelvis, se ha eliminado la mesa y se han cuantizado los valores a pasos de 3 UH. La TAC original acaba en el trocánter menor: los 96 mm inferiores de los fémures (los 64 primeros cortes, sobre fondo negro) son una **prolongación simulada**, no datos reales.

> Wasserthal J. et al. *TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images.* Radiology: Artificial Intelligence, 2023. [doi:10.1148/ryai.230024](https://doi.org/10.1148/ryai.230024)
