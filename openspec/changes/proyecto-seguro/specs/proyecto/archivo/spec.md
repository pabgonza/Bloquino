# Spec Delta

## ADDED Requirements

### Requirement: Revisar antes de reemplazar
Abrir un archivo SHALL revisar placas, piezas, cables, archivos y bloques antes de tocar el proyecto en curso. Si alguno no es válido, SHALL avisar en español y el proyecto en curso SHALL quedar intacto y utilizable.

#### Scenario: Pieza incompleta
- **WHEN** el alumno abre un archivo en que a una pieza le faltan sus propiedades
- **THEN** ve que el archivo está dañado, conserva su proyecto y puede abrir otro archivo a continuación

#### Scenario: Cable dañado
- **WHEN** el alumno abre un archivo con un cable sin extremos
- **THEN** ve el mismo aviso, en español, y su proyecto no cambia

### Requirement: Proyecto de una versión más nueva
Un archivo hecho con una versión más nueva, porque declara un formato mayor o usa un bloque o una pieza que esta versión no conoce, SHALL rechazarse con un mensaje que lo diga y pida actualizar Bloquino.

#### Scenario: Bloque que no existe aquí
- **WHEN** el alumno abre un proyecto con un bloque que su versión de Bloquino no tiene
- **THEN** ve que el proyecto se hizo con un Bloquino más nuevo, y su proyecto no cambia
