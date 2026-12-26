# Proposal

> Perfil: solo la propuesta. Se detalla con `h13-mis-proyectos` y `h14-web-publica` en uso.

## Why

El alumno arma algo en la sala y no lo tiene en su casa. La meta (2026-12-24) es entrar con su usuario, como en Scratch, y tener sus proyectos arriba, en cualquier equipo.

Los usuarios tienen entre 9 y 12 años. Eso decide el diseño: guardar lo menos posible de ellos.

## What Changes

- **Cuenta solo para adultos** (profesor o apoderado), con correo.
- **Grupos**: el adulto crea un grupo y agrega apodos. El niño entra con el código del grupo, su apodo y una palabra secreta. Una familia es un grupo de uno. Sin correo, nombre real, foto ni fecha de nacimiento.
- **Proyectos arriba**: se guarda primero en el equipo y después en la nube. Sin internet se trabaja igual, y el indicador dice si ya subió.
- **Dos equipos a la vez**: cada proyecto lleva una revisión. Si cambió en los dos, el segundo se guarda como copia; nunca se pisa.
- **Traer lo del equipo**: al entrar por primera vez, se ofrece subir los proyectos que ya había.
- **El adulto ve y ordena**: proyectos de su grupo, cambiar una palabra secreta, borrar a un alumno con todo lo suyo, descargar todo.
- **Salir** visible, pensado para computadores compartidos.
- **Sin cuenta se puede seguir usando todo lo demás.**

Fuera: galería pública, comentarios, seguir a otros, tareas y notas, colaboración en vivo. Publicar proyectos de niños exige moderarlos.

## Capabilities

### New Capabilities
- `cuentas/grupos`, `proyecto/nube`

### Modified Capabilities
- `proyecto/mis-proyectos`, `proyecto/autosave-local`

## Impact

- Segunda versión de `Almacen` (h13). Una función de servidor pequeña para crear alumnos y validar su entrada.
- Costo: gratis en el piloto; desde US$25 al mes en serio.
- Legal: aviso de privacidad, autorización del apoderado y forma de borrar y exportar. La [Ley 21.719](https://www.leychile.cl/Consulta/obtxml?opt=7&idNorma=1209272) pide el consentimiento de los padres para menores de 14 y rige desde el 15 de octubre de 2027. Revisarlo con un abogado antes de invitar a otros colegios.

## Cómo partirlo

1. **h15a**: adulto con correo, y sus proyectos en la nube. Prueba guardado, conflictos y falta de conexión con un usuario real: Pablo.
2. **h15b**: grupos y entrada de niños, con tests de que ningún alumno, grupo ni visitante lee lo ajeno.
3. **Piloto** con un curso, y recién después otros profesores.

Antes del piloto: 20 entradas a la vez desde la misma red, un servicio de correo para las altas de adultos (el que trae Supabase es solo para pruebas) y una copia de respaldo periódica, que el plan gratis no incluye.

## Decisiones abiertas

1. **Servicio**: Supabase (Postgres, São Paulo, se puede exportar y alojar aparte; el plan gratis se pausa tras una semana sin uso), Firebase (Santiago, sin pausa, atado a Google) o PocketBase en un servidor propio (también correría en la sala; aún sin versión 1.0). Recomendación: Supabase.
2. **Palabra secreta**: escrita, o elegir dibujos. Recomendación: escrita, elegida de una lista. Límite de intentos por apodo y no por IP, porque una sala entera sale por la misma.
3. **Apodos**: los escribe el adulto, no el niño. Evita nombres reales y groserías.
4. **Retención**: borrar un grupo sin uso tras un año, con aviso al adulto.
5. **Entrar con Google**: solo adultos, si lo piden.
6. **Cómo se identifica un niño ante la base de datos**: un usuario real por niño, con un correo inventado que nadie usa, creado por la función de servidor. Recomendación: sí; así las reglas de acceso son las normales del servicio y no se escriben credenciales propias.
