# Spec Delta

## ADDED Requirements

### Requirement: La pestaña atrasada no abre otro proyecto
Mientras la página avisa que el proyecto se abrió en otra pestaña y ya no guarda, Nuevo y Abrir SHALL estar deshabilitados.

#### Scenario: Abrir en la pestaña atrasada
- **WHEN** la página avisa que el proyecto se abrió en otra pestaña
- **THEN** Abrir no responde, y tras traer la otra versión vuelve a funcionar
