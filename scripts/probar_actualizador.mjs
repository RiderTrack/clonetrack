// Prueba rápida del comparador de versiones del actualizador (node puro).
// Replica exactamente la lógica de esVersionMayor en
// src/core/actualizador/actualizador.ts.
function esMayor(a, b) {
  const na = a.split('.').map((n) => parseInt(n, 10) || 0)
  const nb = b.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(na.length, nb.length); i++) {
    const d = (na[i] ?? 0) - (nb[i] ?? 0)
    if (d !== 0) return d > 0
  }
  return false
}

const casos = [
  ['1.0.1', '1.0.0', true],
  ['1.10.0', '1.9.3', true],
  ['1.0.0', '1.0.0', false],
  ['2.0', '1.9.9', true],
  ['1.0.0', '1.0.1', false],
  ['1.0.0.1', '1.0.0', true],
]

let fallos = 0
for (const [a, b, esperado] of casos) {
  const r = esMayor(a, b)
  const ok = r === esperado
  if (!ok) fallos++
  console.log(`${ok ? '✅' : '❌'} esVersionMayor(${a}, ${b}) = ${r} (esperado ${esperado})`)
}
process.exit(fallos > 0 ? 1 : 0)
