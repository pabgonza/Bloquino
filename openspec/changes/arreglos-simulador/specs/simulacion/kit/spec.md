# Spec Delta

## ADDED Requirements

### Requirement: Volver a iniciar parte de cero
Al detener e iniciar de nuevo, con o sin cambios en el programa, no SHALL quedar en los componentes estado de tiempo, sonido o lectura de la corrida anterior. El servo SHALL conservar la posición física del brazo, como uno real.

#### Scenario: Servo tras una corrida larga
- **WHEN** el alumno simula un servo que va y viene entre 0° y 90°, lo detiene en 90° después de varios segundos y vuelve a iniciar sin cambiar nada
- **THEN** el brazo parte desde 90° hacia 0° a velocidad normal y nunca sale del rango de 0° a 180°

#### Scenario: Buzzer tras otra corrida
- **WHEN** una corrida usó el buzzer con `analogWrite` y la siguiente toca una nota
- **THEN** la nota suena

### Requirement: Piezas conectadas por completo
El servo SHALL moverse solo con señal, 5 V y GND conectados a la placa, y el buzzer SHALL sonar solo con una patita al pin que toca y la otra a GND. La conexión vale directa, por la protoboard o por los contactos que un botón une siempre.

#### Scenario: Servo sin alimentación
- **WHEN** el servo tiene solo el cable de señal y el alumno inicia la simulación
- **THEN** el servo no se mueve

#### Scenario: Servo sin señal
- **WHEN** el servo tiene 5 V y GND, pero no el cable de señal
- **THEN** el servo se queda donde estaba

#### Scenario: Servo con la alimentación al revés
- **WHEN** el cable de 5 V del servo va a GND y el de GND a 5 V
- **THEN** el servo no se mueve

#### Scenario: GND a través de un botón
- **WHEN** el buzzer del ejemplo «Latido» llega a GND por las dos patitas de un mismo lado del botón, que están unidas por dentro
- **THEN** suena

#### Scenario: Buzzer con una patita suelta
- **WHEN** el buzzer tiene una patita al pin 8 y la otra sin conectar
- **THEN** no suena

### Requirement: Cambios de cables con la protoboard de por medio
Un cambio en cualquier cable del camino entre un componente y la placa SHALL valer desde ese momento, también si el cable no toca al componente.

#### Scenario: Cambiar el cable de la placa
- **WHEN** un servo llega al pin 9 a través de la protoboard, el alumno mueve ese cable del pin 9 al 10 y vuelve a iniciar sin tocar el programa, que usa el 9
- **THEN** el servo deja de moverse

### Requirement: Aviso de LED RGB sin resistencias
La revisión del circuito SHALL avisar, antes de simular, de un LED RGB con un color y su patita común unidos a la placa sin ninguna resistencia de por medio. El alumno SHALL poder simular igual.

#### Scenario: RGB directo a la placa
- **WHEN** el alumno conecta el LED RGB directo a los pines 9, 10, 11 y a 5 V, y pulsa Iniciar simulación
- **THEN** ve en «Revisa tu circuito» que cada color necesita una resistencia

#### Scenario: RGB con resistencias
- **WHEN** cada color pasa por una resistencia
- **THEN** no hay aviso

### Requirement: Simulación más lenta que el reloj
Si la simulación avanza a menos del 80 % del tiempo real durante unos segundos, la página SHALL avisarlo con un texto discreto y SHALL quitarlo cuando se recupera.

#### Scenario: Notebook lento
- **WHEN** el equipo solo alcanza a simular la mitad del tiempo real
- **THEN** el alumno ve que su computador va lento y que las esperas durarán más
