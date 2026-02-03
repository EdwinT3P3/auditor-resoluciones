'use client';

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UploadCloud, FileText, FileSpreadsheet, Download, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { procesarResoluciones, Faltante } from '@/lib/detector_ant';
import { cn } from '@/lib/utils';

export default function AuditorPro() {
  const [faltantes, setFaltantes] = useState<Faltante[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: 'binary' });
      const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      setFaltantes(procesarResoluciones(data));
    };
    reader.readAsBinaryString(file);
  };

  // Datos para el gráfico
  const stats = Object.values(faltantes.reduce((acc: any, curr) => {
    acc[curr.anio] = acc[curr.anio] || { name: curr.anio, total: 0 };
    acc[curr.anio].total++;
    return acc;
  }, {}));

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("REPORTE DE AUDITORÍA INTERNA", 14, 20);
    doc.setFontSize(10);
    doc.text(`Documento: ${fileName} | Faltantes: ${faltantes.length}`, 14, 28);
    
    autoTable(doc, {
      startY: 35,
      head: [['TÍTULO FALTANTE', 'TIPO', 'SERIE']],
      body: faltantes.map(f => [f.formateado, f.tipo, f.serie]),
      headStyles: { fillColor: [30, 41, 59] }
    });
    doc.save("Reporte_Auditoria.pdf");
  };

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black text-slate-800">AUDITOR PRO V2</h1>
            <p className="text-slate-500 text-sm">Detección de saltos correlativos en normas legales</p>
          </div>
          {faltantes.length > 0 && (
            <div className="flex gap-2">
              <button onClick={exportPDF} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-700 transition-colors">
                <FileText size={18}/> PDF
              </button>
              <button onClick={() => window.location.reload()} className="bg-slate-200 text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-300">
                Nuevo
              </button>
            </div>
          )}
        </header>

        {!fileName ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-4 border-dashed border-slate-200 rounded-3xl p-20 bg-white flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all"
          >
            <input type="file" ref={fileInputRef} onChange={handleFile} accept=".xlsx,.csv" className="hidden" />
            <UploadCloud size={60} className="text-slate-300 mb-4" />
            <h2 className="text-xl font-bold text-slate-600">Importar Archivo desde Explorador</h2>
            <p className="text-slate-400 mt-2">Soporta Excel (.xlsx) y CSV exportados de Gob.pe</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Gráfico de Faltantes */}
            <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <BarChart3 className="text-blue-500" /> Faltantes por Año
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats}>
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '10px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Bar dataKey="total" radius={[4, 4, 4, 4]}>
                      {stats.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.name === '2026' ? '#ef4444' : '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Tabla de Resultados */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <span className="font-bold text-slate-700">Listado de Correlativos Saltados</span>
                <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-black">{faltantes.length} Hallazgos</span>
              </div>
              <div className="overflow-y-auto max-h-[500px]">
                <table className="w-full text-left">
                  <thead className="bg-white sticky top-0 shadow-sm">
                    <tr className="text-xs font-bold text-slate-400 uppercase">
                      <th className="p-4">Título Esperado</th>
                      <th className="p-4">Serie</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {faltantes.map((f, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-mono text-red-600 font-bold">{f.formateado}</td>
                        <td className="p-4 text-slate-500 text-sm">{f.serie}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}