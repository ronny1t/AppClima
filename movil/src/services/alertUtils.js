import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export async function calcularUmbrales(records) {
  if (records.length < 3) return null;
  const campos = ['temperature', 'humidity', 'windSpeed', 'pressure', 'rain'];
  const stats = {};
  campos.forEach(c => {
    const vals = records.map(r => r[c]).filter(v => v != null && !isNaN(v));
    if (vals.length < 3) { stats[c] = null; return; }
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
    const std = Math.sqrt(variance);
    stats[c] = { min: mean - 2 * std, max: mean + 2 * std, mean, std, count: vals.length };
  });
  return stats;
}

export async function guardarUmbrales(city, stats) {
  if (!db) return;
  try {
    await addDoc(collection(db, 'umbrales'), {
      city,
      stats,
      creado: serverTimestamp(),
    });
  } catch (e) {
    console.warn('Error guardando umbrales:', e.message);
  }
}

export async function verificarAlertas(record) {
  if (!db || !record?.city) return;
  try {
    const q = query(collection(db, 'umbrales'), where('city', '==', record.city));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const umbral = snap.docs[snap.docs.length - 1].data().stats;
    if (!umbral) return;
    const alertas = [];
    const checks = [
      { campo: 'temperature', label: 'Temperatura', unidad: '°C' },
      { campo: 'humidity', label: 'Humedad', unidad: '%' },
      { campo: 'windSpeed', label: 'Viento', unidad: 'm/s' },
      { campo: 'pressure', label: 'Presion', unidad: 'hPa' },
      { campo: 'rain', label: 'Lluvia', unidad: 'mm' },
    ];
    checks.forEach(({ campo, label, unidad }) => {
      const s = umbral[campo];
      if (!s) return;
      const val = record[campo];
      if (val == null || isNaN(val)) return;
      if (val < s.min) {
        alertas.push({ tipo: 'bajo', mensaje: `${label} muy baja: ${val}${unidad} (min esperado: ${s.min.toFixed(1)}${unidad})` });
      } else if (val > s.max) {
        alertas.push({ tipo: 'alto', mensaje: `${label} muy alta: ${val}${unidad} (max esperado: ${s.max.toFixed(1)}${unidad})` });
      }
    });
    for (const a of alertas) {
      await addDoc(collection(db, 'alertas'), {
        userId: record.userId || null,
        city: record.city,
        tipo: a.tipo,
        mensaje: a.mensaje,
        leido: false,
        timestamp: serverTimestamp(),
      });
    }
  } catch (e) {
    console.warn('Error verificando alertas:', e.message);
  }
}
