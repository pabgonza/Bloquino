# Spec Delta

## MODIFIED Requirements

### Requirement: Solo la compilación sale a la red
De los servicios del backend, la imagen SHALL exponer a la red solo iniciar una compilación, consultar su resultado y el estado del servicio. Los demás (instalar o desinstalar librerías o placas, grabar placas, proxy de red) SHALL responder que no existen.

#### Scenario: Instalar una librería desde otro equipo
- **WHEN** alguien en la red pide al backend instalar o desinstalar una librería
- **THEN** recibe un error y las librerías de la imagen no cambian

#### Scenario: Instalar otra placa desde otro equipo
- **WHEN** alguien en la red pide al backend preparar el compilador de otra placa
- **THEN** recibe un error y la imagen no descarga nada

## ADDED Requirements

### Requirement: Solo programas del kit
El servicio de compilación de la sala SHALL aceptar solo programas para Arduino UNO, con archivos `.ino`, `.h`, `.cpp` o `.c` sin carpetas en el nombre. Cualquier otro pedido SHALL rechazarse sin llegar al compilador.

#### Scenario: Archivo de configuración
- **WHEN** un pedido trae un archivo `sketch.yaml`
- **THEN** se rechaza y no se descarga ni se compila nada

#### Scenario: Otra placa
- **WHEN** un pedido es para un ESP32
- **THEN** se rechaza y no se instala nada

### Requirement: Compilar sin privilegios
El compilador SHALL correr con un usuario sin privilegios, que no SHALL poder leer las claves del certificado ni modificar la página, el compilador o las librerías.

#### Scenario: Programa que busca la clave
- **WHEN** un programa intenta incluir el archivo de la clave de la autoridad certificadora
- **THEN** la compilación falla por falta de permiso y no muestra su contenido

### Requirement: Una compilación no detiene la clase
Cada compilación SHALL tener un tiempo límite. Al cumplirse, SHALL terminar con todos sus procesos y el alumno SHALL ver que tardó demasiado. El contenedor SHALL tener tope de memoria y de procesos.

#### Scenario: Programa que no termina de compilar
- **WHEN** un alumno envía un programa que hace trabajar al compilador sin fin
- **THEN** recibe el aviso al cumplirse el límite, y los demás siguen compilando
