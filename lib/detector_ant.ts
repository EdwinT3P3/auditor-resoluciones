export interface Faltante {
  correlativo: number;
  formateado: string;
  serie: string;
  anio: string;
  tipo: string;
}

export function procesarResoluciones(data: any[]): Faltante[] {
  const grupos: Record<string, number[]> = {};

  data.forEach(row => {
    const titulo = String(row['Título'] || '');
    const match = titulo.match(/(\d+)-(\d{4})-([\w\s/]+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      const anio = match[2];
      const serieCompleta = `${anio}-${match[3].trim()}`;
      if (!grupos[serieCompleta]) grupos[serieCompleta] = [];
      grupos[serieCompleta].push(num);
    }
  });

  const resultados: Faltante[] = [];
  for (const serie in grupos) {
    const presentes = new Set(grupos[serie]);
    const maximo = Math.max(...grupos[serie]);
    const anio = serie.split('-')[0];

    // Iniciamos en 1 para detectar faltantes al principio del año
    for (let i = 1; i <= maximo; i++) {
      if (!presentes.has(i)) {
        resultados.push({
          correlativo: i,
          formateado: `${String(i).padStart(3, '0')}-${serie}`,
          serie: serie,
          anio: anio,
          tipo: serie.includes('DG') ? 'Directoral' : 'RRHH/Otros'
        });
      }
    }
  }
  return resultados.sort((a, b) => a.serie.localeCompare(b.serie) || a.correlativo - b.correlativo);
}