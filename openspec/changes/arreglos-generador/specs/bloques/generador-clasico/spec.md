# Spec Delta

## ADDED Requirements

### Requirement: Cualquier nombre de variable
Una variable con cualquier nombre SHALL generar un programa que compila y SHALL NOT compartir su valor con otra variable, una función, un pin ni un dato interno del generador. Un nombre que no choca SHALL aparecer en el código tal como hoy.

#### Scenario: Palabra reservada
- **WHEN** el alumno crea una variable llamada `int`, `tone`, `A0` o `cronometro` y la usa
- **THEN** el programa compila y la variable guarda lo que se le fija

#### Scenario: Nombre interno con varios programas
- **WHEN** hay dos programas y uno fija en 5 una variable llamada `paso`
- **THEN** los dos programas siguen corriendo y la variable vale 5

#### Scenario: Nombres que se parecen
- **WHEN** el alumno tiene una variable `año` y otra `ano`
- **THEN** cada una guarda su propio valor

#### Scenario: Nombre sin choque
- **WHEN** la variable se llama `distancia`
- **THEN** en el código se llama `distancia`

### Requirement: Cuentas sin desborde
Las esperas, los contadores y topes de `repetir` y `contar`, y las multiplicaciones SHALL dar el resultado correcto hasta al menos 16 millones, aunque sus datos sean números enteros chicos.

#### Scenario: Esperas que crecen
- **WHEN** el programa cuenta `i` de 1 a 60 y espera `i` segundos en cada vuelta
- **THEN** la vuelta 40 espera 40 segundos

#### Scenario: Multiplicar dos números
- **WHEN** el programa escribe el resultado de 200 × 200
- **THEN** escribe 40000

### Requirement: Una entrada, una lectura
Cada entrada de un bloque SHALL evaluarse una sola vez por ejecución del bloque. La condición de `mientras` y la de `esperar hasta` SHALL evaluarse en cada vuelta.

#### Scenario: Repetir al azar
- **WHEN** el programa usa `repetir (número al azar entre 1 y 6)`
- **THEN** el número se sortea una vez, antes de la primera vuelta

#### Scenario: Contar hasta una medida
- **WHEN** el programa usa `contar i de 1 a (número al azar entre 5 y 10)`
- **THEN** el tope se sortea una vez, antes de la primera vuelta

#### Scenario: Restringir una medida
- **WHEN** el programa usa `restringir (distancia en cm) entre 0 y 100`
- **THEN** el sensor mide una vez

### Requirement: Los textos no son código
Un comentario, un texto o el nombre de un bloque propio SHALL NOT cambiar lo que hace el resto del programa, con cualquier carácter que contengan.

#### Scenario: Comentario con barra invertida
- **WHEN** un comentario termina en `\` y le sigue un bloque que enciende un LED
- **THEN** el LED se enciende
