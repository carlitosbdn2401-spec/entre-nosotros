from pathlib import Path
p = Path("www/index.html")
s = p.read_text()
marker = "/* Aro dorado metalico de lujo */"
css = Path("purpurina.css").read_text()
assert marker in s, "No se encontro el marcador"
assert "purpurinaPremio" not in s, "La animacion ya esta insertada"
p.write_text(s.replace(marker, css + "\n" + marker, 1))
print("Purpurina integrada correctamente")
