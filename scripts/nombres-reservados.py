"""Nombres que un sketch no puede usar para sus variables, según el compilador.

Corre dentro de la imagen de la sala y escribe la lista que lee el generador de
bloques. Repetirlo al agregar una librería o cambiar el core:

  docker exec -i bloquino python - < scripts/nombres-reservados.py > frontend/src/blocks/generador/reservados.json
"""
import glob
import json
import re
import subprocess

DATOS = '/opt/arduino/datos/packages/arduino'
HERRAMIENTAS = glob.glob(f'{DATOS}/tools/avr-gcc/*/bin')[0]
CORE = glob.glob(f'{DATOS}/hardware/avr/*')[0]
rutas = [f'{CORE}/cores/arduino', f'{CORE}/variants/standard']
for raiz in ('/opt/arduino/usuario/libraries', '/opt/arduino/datos/libraries'):
    for lib in glob.glob(f'{raiz}/*'):
        rutas += [lib, f'{lib}/src']
CABECERA = '''#include <Arduino.h>
#include <Servo.h>
#include <LiquidCrystal.h>
#include <DHT.h>
#include <BuzzerMusic.h>
#define IR_RECEIVE_PIN 10
#define NO_LED_FEEDBACK_CODE
#include <TinyIRReceiver.hpp>
'''


def gcc(codigo, *opciones):
    return subprocess.run(
        [f'{HERRAMIENTAS}/avr-g++', '-mmcu=atmega328p', '-std=gnu++11', '-fpermissive', '-w', '-DF_CPU=16000000L',
         '-DARDUINO=10607', '-DARDUINO_AVR_UNO', '-DARDUINO_ARCH_AVR', *[f'-I{r}' for r in rutas], *opciones, '-x', 'c++', '-'],
        input=codigo, capture_output=True, text=True)


ident = r'[A-Za-z_]\w*'
macros = set(re.findall(rf'^#define ({ident})', gcc(CABECERA, '-dM', '-E').stdout, re.M))
codigo = gcc(CABECERA, '-E', '-P')
assert codigo.returncode == 0, codigo.stderr
# Cada palabra de las cabeceras, declarada como una variable: las que no se
# pueden están tomadas. Los nombres de clase no dan error, pero la taparían.
palabras = sorted(set(re.findall(ident, codigo.stdout)) - macros)
inicio = CABECERA.count('\n')
errores = gcc(CABECERA + ''.join(f'float {p};\n' for p in palabras), '-fsyntax-only', '-fmax-errors=0').stderr
tomadas = {palabras[int(n) - inicio - 1] for n in re.findall(r'^<stdin>:(\d+):\d+: error', errores, re.M)
           if int(n) > inicio}
clases = set(re.findall(rf'\b(?:class|struct|union|enum)\s+({ident})', codigo.stdout))
# Lo que el core y la biblioteca de C definen sin declararlo en una cabecera.
simbolos = set()
for lib in ('libc.a', 'libm.a', 'libgcc.a'):
    ruta = subprocess.run([f'{HERRAMIENTAS}/avr-gcc', '-mmcu=atmega328p', f'-print-file-name={lib}'],
                          capture_output=True, text=True).stdout.strip()
    simbolos |= set(re.findall(rf' [TDBRVW] ({ident})$', subprocess.run(
        [f'{HERRAMIENTAS}/avr-nm', '-g', ruta], capture_output=True, text=True).stdout, re.M))
CPP = '''alignas alignof and and_eq asm auto bitand bitor bool break case catch char char16_t char32_t class compl const
const_cast constexpr continue decltype default delete do double dynamic_cast else enum explicit export extern false
float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private
protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch
template this thread_local throw true try typedef typeid typename typeof union unsigned using virtual void volatile
wchar_t while xor xor_eq main setup loop timer0_millis timer0_overflow_count timer0_fract'''.split()
# El generador no da nombres que empiecen con __.
todas = sorted(n for n in macros | tomadas | clases | simbolos | set(CPP) if not n.startswith('__'))
print(json.dumps(' '.join(todas)))
