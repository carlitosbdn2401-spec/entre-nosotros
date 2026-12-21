from pathlib import Path

p = Path("www/index.html")
s = p.read_text()

if 'id="ruleta-gajos"' not in s:
    raise SystemExit("ERROR: no encuentro la capa de los gajos.")

if "/* RULETA 40 GAJOS */" in s:
    raise SystemExit("Los estilos de los 40 gajos ya existen.")

css = """
/* RULETA 40 GAJOS */
.ruleta-gajos {
  background: repeating-conic-gradient(
    from -4.5deg,
    #d8b779 0deg 0.7deg,
    transparent 0.7deg 9deg
  );
}
.ruleta-marca {
  position: absolute;
  width: 27px;
  height: 27px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  line-height: 1;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 2px 2px #000c);
}
"""

pos = s.rfind("</style>")
if pos < 0:
    raise SystemExit("ERROR: no encuentro el cierre de estilos.")

s = s[:pos] + css + "\n" + s[pos:]
p.write_text(s)
print("OK: estilos preparados para los 40 gajos.")
print("HTML:", len(s), "caracteres")
