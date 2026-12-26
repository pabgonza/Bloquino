# Spec Delta

## ADDED Requirements

### Requirement: Azar distinto cada vez
`número al azar` SHALL dar una secuencia distinta cada vez que la placa arranca, si queda una entrada analógica libre.

#### Scenario: Dado
- **WHEN** el alumno reinicia la placa real varias veces con un programa que tira un dado
- **THEN** la secuencia no es siempre la misma

### Requirement: Aviso de pines que chocan
El editor SHALL avisar, en el bloque, cuando un pin se usa para dos cosas incompatibles o cuando se pide brillo en un pin que otro bloque del programa deja sin brillo (9 y 10 con un servo, 3 y 11 con sonido). El aviso SHALL NOT impedir simular ni cargar.

#### Scenario: Servo y LED RGB
- **WHEN** el programa mueve un servo y además fija el brillo del pin 10
- **THEN** el bloque del brillo avisa que con un servo ese pin solo prende y apaga, y sugiere otro

#### Scenario: Sin choque
- **WHEN** el programa mueve un servo en el pin 9 y fija el brillo del pin 5
- **THEN** no hay avisos

### Requirement: Pines propuestos sin repetir
La paleta SHALL NOT proponer un mismo pin para dos componentes distintos del kit, salvo las pantallas, que ocupan muchos. El servo y el LED RGB SHALL poder usarse juntos con los pines con que salen.

#### Scenario: Servo y LED RGB de la paleta
- **WHEN** el alumno arrastra el bloque del servo y el del color del LED RGB sin cambiar sus pines
- **THEN** no hay avisos de choque
