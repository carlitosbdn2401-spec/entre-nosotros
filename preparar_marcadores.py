from pathlib import Path

p = Path("www/js/ruleta.js")
s = p.read_text()
ancla = "\nfunction actualizarContador() {"

if "function crearGajosRuleta()" in s:
    raise SystemExit("Los marcadores ya están preparados.")

codigo = """
const capaGajos = document.getElementById("ruleta-gajos");

function crearGajosRuleta() {
  if (!capaGajos) return;

  const cantidades = [12, 10, 8, 7, 1, 2];
  const orden = cantidades.flatMap((cantidad, indice) =>
    Array(cantidad).fill(indice)
  );

  for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }

  capaGajos.replaceChildren();

  orden.forEach((premioIndice, gajoIndice) => {
    const marca = document.createElement("span");
    const angulo = (gajoIndice + 0.5) * 9;
    const radio = 36 * Math.PI / 180;
    const radianes = angulo * radio;
    marca.className = "ruleta-marca";
    marca.dataset.premioIndice = premioIndice;
    marca.dataset.gajoIndice = gajoIndice;
    marca.textContent = premios[premioIndice].icono;
    marca.style.left = `${50 + Math.sin(radianes) * 36}%`;
    marca.style.top = `${50 - Math.cos(radianes) * 36}%`;
    capaGajos.appendChild(marca);
  });
}

crearGajosRuleta();
"""

if ancla not in s:
    raise SystemExit("ERROR: no encuentro el punto de inserción.")

p.write_text(s.replace(ancla, "\n" + codigo + ancla, 1))
print("OK: función de 40 marcadores añadida.")
print("Firebase y porcentajes del sorteo no modificados.")
