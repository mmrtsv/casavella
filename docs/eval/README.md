# Evaluación de SEO y visibilidad

Una nota repetible de cómo sale La Casa Vella en buscadores y asistentes de IA, guardada en el tiempo. Sirve para dos cosas: elegir el siguiente cambio (lo que peor puntúa) y saber si los anteriores funcionaron (la pregunta de cada cambio, antes y después). La calcula `python3 seo_eval.py`; la rutina diaria y la semanal la ejecutan (`docs/seo-diaria.md`, `docs/seo-rutina.md`).

## Las dos notas

Van de 0 a 100 y se miran por separado, porque una puede moverse sin la otra.

**Web** es lo que controla la casa. El script lee la web publicada y comprueba cada página del sitemap (responde 200, canónica, los tres idiomas en `hreflang`, título de hasta 65 caracteres, descripción de 70 a 160, un solo `h1`, datos estructurados que se leen) y, una vez, `llms.txt` contra `/api/settings` (precios, horas, descuentos, días del restaurante, noches ocupadas, enlaces sin fechas pasadas), las horas de entrada y salida en las tres portadas, `robots.txt`, que los rastreadores de IA reciben 200, la redirección por idioma y la clave de IndexNow. Cada comprobación pesa lo mismo; una que cubre muchas páginas vale la parte de páginas que pasan.

**Visibilidad** son las 15 preguntas de `questions.json` (las de `docs/aeo.md`, sección 1). Un script no puede buscarlas: cada lunes la rutina las busca tal como están escritas y apunta la ronda en `rounds/AAAA-MM-DD.json`. Cada pregunta vale de 0 a 3:

| Puntos | Qué pasa |
| --- | --- |
| 0 | La casa no sale. |
| 1 | Solo la nombra una página de terceros (una ficha, un directorio). |
| 2 | casavellarural.com está entre los resultados. |
| 3 | casavellarural.com está entre los tres primeros o la respuesta la cita. |

La pregunta de marca (P10) lleva `facts`: los datos que la respuesta debe dar bien. Si la ronda apunta `"facts_ok": false`, vale 1 como mucho aunque la web salga.

Una ronda:

```json
{ "date": "2027-01-04", "engine": "WebSearch de la rutina",
  "results": { "P16": { "level": 0, "sources": "Balneario Prats, Yumping" },
               "P10": { "level": 2, "position": 7, "facts_ok": false, "note": "da entrada a las 11 h" } } }
```

## Qué se guarda

- `history.csv`: una fila por día con las dos notas, la ronda usada y las comprobaciones que fallan.
- `rounds/`: una ronda de preguntas por semana. La del 28 de diciembre de 2026 se pasó a este formato desde `docs/aeo.md`, sin volver a buscar; las diez anteriores siguen allí.
- `changes.json`: cada cambio hecho para mover la nota, con su fecha y las preguntas a las que apunta. El script enseña los puntos de esas preguntas en la ronda anterior al cambio y en la última.

## Cómo se usa

1. `python3 seo_eval.py` (con `--dry` no guarda nada).
2. El siguiente cambio sale de lo que peor puntúa: primero una comprobación de la web que falla (son rápidas y seguras), después la pregunta perdida cuya página propia se puede mejorar (los diagnósticos de `docs/aeo.md`, sección 2). Una nota baja es un candidato, no una orden: un cambio que solo mueve el número y no ayuda a quien busca no se hace.
3. El cambio se apunta en `changes.json` y la fila del día se guarda con el commit.
4. Una pregunta necesita semanas para moverse. Lo que la mueve se repite en preguntas parecidas; lo que no la mueve en cuatro rondas, no.

## Lo que la nota no mide

Las preguntas se buscan con el buscador de la rutina, que no es Google ni ChatGPT. Los datos reales (clics e impresiones de Search Console, visitas y reservas que llegan de asistentes en PostHog) se añadirán cuando haya acceso; hasta entonces, la nota es una aproximación.
