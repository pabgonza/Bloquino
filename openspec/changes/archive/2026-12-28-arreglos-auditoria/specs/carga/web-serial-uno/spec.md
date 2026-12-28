# Spec Delta

## ADDED Requirements

### Requirement: Un puerto que no abre no traba la placa
Si el puerto de una placa no se puede abrir, la próxima carga SHALL pedir elegirlo de nuevo, sin quitarle el permiso. Si la placa real se desconecta, su puerto SHALL olvidarse y la próxima carga SHALL usar otro ya autorizado o pedir elegirlo.

#### Scenario: Puerto ocupado
- **WHEN** el puerto está ocupado por otro programa, el alumno lo cierra y vuelve a cargar
- **THEN** elige la placa y la carga funciona, sin recargar la página

#### Scenario: Cable cambiado de puerto USB
- **WHEN** el alumno conecta la placa en otro puerto USB y vuelve a cargar
- **THEN** la carga no falla por el puerto anterior
