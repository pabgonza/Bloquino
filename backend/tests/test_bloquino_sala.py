"""Bloquino: lo que acepta el compilador de la sala y su tiempo límite.

Corre dentro de la imagen, que trae las dependencias (no trae pytest):
  docker run --rm -v "$PWD/backend/tests:/app/tests" --entrypoint setpriv bloquino:sala \
    --reuid=bloquino --regid=bloquino --init-groups env HOME=/home/bloquino \
    python -m unittest tests.test_bloquino_sala -v
"""
import asyncio
import os
import time
import unittest
from pathlib import Path

os.environ["BLOQUINO_SOLO_UNO"] = "1"
os.environ["BLOQUINO_LIMITE_S"] = "8"

from fastapi import HTTPException  # noqa: E402

from app.api.routes.compile import CompileRequest, _resolve_files, arduino_cli  # noqa: E402

UNO = "arduino:avr:uno"
VACIO = "void setup(){}\nvoid loop(){}\n"


def pedido(*nombres, placa=UNO, **extra):
    return CompileRequest(files=[{"name": n, "content": VACIO} for n in nombres], board_fqbn=placa, **extra)


def vivos(programa):
    """Cuántos hay corriendo. Un zombi ya murió: lo recoge el proceso 1 (bash en la sala)."""
    n = 0
    for p in Path("/proc").glob("[0-9]*/stat"):
        try:
            nombre, _, resto = p.read_text().partition("(")[2].rpartition(")")
            n += nombre == programa and resto.split()[0] != "Z"
        except OSError:
            pass
    return n


class Sala(unittest.TestCase):
    def test_acepta_programas_del_kit(self):
        self.assertEqual(len(_resolve_files(pedido("sketch.ino", "notas.h", "mi-lib_2.cpp", "a.c"))), 4)

    def test_rechaza_otros_archivos(self):
        for nombre in ("sketch.yaml", "a/b.h", "a\\b.h", "canción.h", "x.S", "x.ino\n", ".ino", "x.h.txt"):
            with self.subTest(nombre), self.assertRaises(HTTPException) as e:
                _resolve_files(pedido("sketch.ino", nombre))
            self.assertEqual(e.exception.status_code, 422)

    def test_rechaza_otras_placas(self):
        for placa in ("esp32:esp32:esp32", "arduino:avr:nano", UNO + ":x=y", "--help"):
            with self.subTest(placa), self.assertRaises(HTTPException):
                _resolve_files(pedido("sketch.ino", placa=placa))
        with self.assertRaises(HTTPException):
            _resolve_files(pedido("sketch.ino", language="espidf"))

    def test_compila(self):
        r = asyncio.run(arduino_cli.compile([{"name": "sketch.ino", "content": VACIO}], UNO))
        self.assertTrue(r["success"], r)

    def test_corta_lo_que_no_termina(self):
        inicio = time.monotonic()
        # Cada archivo incluye dos veces al siguiente: 2^30 inclusiones, sin error.
        cadena = [{"name": f"h{i}.h", "content": f'#include "h{i + 1}.h"\n' * 2} for i in range(30)]
        r = asyncio.run(arduino_cli.compile(
            [{"name": "sketch.ino", "content": '#include "h0.h"\n' + VACIO}, *cadena,
             {"name": "h30.h", "content": "\n"}], UNO))
        self.assertFalse(r["success"])
        self.assertIn("tardó demasiado", r["error"])
        self.assertLess(time.monotonic() - inicio, 15)
        self.assertEqual((vivos("cc1plus"), vivos("arduino-cli"), vivos("avr-g++")), (0, 0, 0))


if __name__ == "__main__":
    unittest.main()
