# Spec Delta

## ADDED Requirements

### Requirement: El contador vale solo en su bucle
La variable de `contar` SHALL valer solo dentro de su bucle, igual con un programa que con varios: SHALL NOT cambiar la variable del mismo nombre que el programa usa fuera, ni la de otro `contar` que lo rodea.

#### Scenario: Contar dentro de contar
- **WHEN** un programa con otro script tiene `contar i de 1 a 3` dentro de `contar i de 1 a 3`
- **THEN** lo de adentro corre 9 veces

#### Scenario: La variable de afuera
- **WHEN** un programa con otro script fija `i` en 50, hace `contar i de 1 a 3` y muestra `i`
- **THEN** muestra 50
