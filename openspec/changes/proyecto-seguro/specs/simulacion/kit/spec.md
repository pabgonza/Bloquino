# Spec Delta

## ADDED Requirements

### Requirement: Se simula lo que está a la vista
Iniciar simulación SHALL ejecutar el programa que muestra el editor en cada placa. Mientras una compilación o una carga está en curso, Iniciar y Cargar SHALL estar deshabilitados, y un cambio hecho entre medio SHALL obligar a compilar de nuevo.

#### Scenario: Placa pegada
- **WHEN** el alumno simula, detiene, copia y pega la placa, y vuelve a iniciar
- **THEN** corren las dos placas

#### Scenario: Cambiar mientras compila
- **WHEN** el alumno pulsa Iniciar y cambia un bloque antes de que termine de compilar
- **THEN** la próxima vez que inicie se compila y corre el programa nuevo

#### Scenario: Clics repetidos
- **WHEN** el alumno pulsa Iniciar cinco veces seguidas
- **THEN** hay una sola compilación

### Requirement: Sin conexión con el compilador
Si la página no logra comunicarse con el compilador, SHALL decirlo como un problema de conexión, tanto al simular como al cargar, y no como un error del programa.

#### Scenario: Notebook del profesor apagado
- **WHEN** el alumno pulsa Iniciar simulación y el servidor no responde
- **THEN** ve que no hay conexión con Bloquino y que le avise al profesor
