'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  UploadCloud, FileText, Filter, Trash2, BarChart3, 
  Moon, Sun, Lock, User, AlertTriangle 
} from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { procesarResoluciones, Faltante } from '@/lib/detector';

export default function AuditorMaster() {
  // CONFIGURACIÓN DE LOGIN
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  // CONFIGURACIÓN DE VISTA
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [faltantes, setFaltantes] = useState<Faltante[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [filtroAnio, setFiltroAnio] = useState('Todos');
  const [filtroTipo, setFiltroTipo] = useState('Todos');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // LOGO BASE64 (Pega aquí el código que convertimos antes)
  const LOGO_INSTITUCIONAL = "data:image/jpeg;base64,..."; 

  // Efecto para el body class del modo oscuro
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (user === 'admin' && pass === '1234') setIsLoggedIn(true);
    else alert('Credenciales incorrectas');
  };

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

  const filteredData = useMemo(() => {
    return faltantes.filter(f => (filtroAnio === 'Todos' || f.anio === filtroAnio) && (filtroTipo === 'Todos' || f.tipo === filtroTipo));
  }, [faltantes, filtroAnio, filtroTipo]);

  const stats = useMemo(() => {
    const map = filteredData.reduce((acc: any, curr) => {
      acc[curr.anio] = acc[curr.anio] || { name: curr.anio, total: 0 };
      acc[curr.anio].total++;
      return acc;
    }, {});
    return Object.values(map);
  }, [filteredData]);

  const exportPDF = () => {
    const doc = new jsPDF();
    try { doc.addImage(LOGO_INSTITUCIONAL, 'JPEG', 14, 10, 30, 22); } catch (e) {}
    doc.setFontSize(16); doc.text("AUDITORÍA DE RESOLUCIONES", 50, 20);
    doc.setFontSize(9); doc.text(`Generado por: ${user} | Fecha: ${new Date().toLocaleDateString()}`, 50, 26);
    autoTable(doc, {
      startY: 35,
      head: [['CORRELATIVO', 'TIPO', 'SERIE']],
      body: filteredData.map(f => [f.formateado, f.tipo, f.serie]),
      headStyles: { fillColor: isDarkMode ? [30, 41, 59] : [37, 99, 235] }
    });
    doc.save(`Auditoria_${new Date().getTime()}.pdf`);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 transition-colors">
        <form onSubmit={handleLogin} className="bg-white dark:bg-zinc-900 p-8 rounded-3xl shadow-xl w-96 border dark:border-zinc-800">
          <div className="flex justify-center mb-6 text-blue-600"><Lock size={40}/></div>
          <h2 className="text-center text-xl font-bold dark:text-white mb-6">Acceso Auditoría</h2>
          <input type="text" placeholder="Usuario" className="w-full mb-4 p-3 rounded-xl border dark:bg-zinc-800 dark:border-zinc-700 dark:text-white outline-none" onChange={e => setUser(e.target.value)} />
          <input type="password" placeholder="Contraseña" className="w-full mb-6 p-3 rounded-xl border dark:bg-zinc-800 dark:border-zinc-700 dark:text-white outline-none" onChange={e => setPass(e.target.value)} />
          <button className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700">Entrar</button>
        </form>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-6 transition-colors">
      <div className="max-w-6xl mx-auto space-y-6">
        <nav className="flex justify-between items-center bg-white dark:bg-zinc-900 p-4 rounded-2xl border dark:border-zinc-800">
          <div className="font-black text-xl flex items-center gap-2">
            <AlertTriangle className="text-amber-500" /> AUDITOR PRO
          </div>
          <div className="flex gap-3">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800">
              {isDarkMode ? <Sun size={20}/> : <Moon size={20}/>}
            </button>
            <button onClick={() => setIsLoggedIn(false)} className="text-sm font-bold text-red-500">Salir</button>
          </div>
        </nav>

        {!fileName ? (
          <div onClick={() => fileInputRef.current?.click()} className="h-64 border-4 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 bg-white dark:bg-zinc-900 transition-all group">
            <input type="file" ref={fileInputRef} onChange={handleFile} accept=".xlsx,.csv" className="hidden" />
            <UploadCloud size={48} className="text-zinc-300 dark:text-zinc-700 group-hover:text-blue-500 mb-2" />
            <p className="font-bold">Cargar Reporte de Normas (Excel)</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
             {/* Gráfica */}
             <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border dark:border-zinc-800 shadow-sm">
                <h3 className="font-bold mb-6 flex items-center gap-2 text-blue-500"><BarChart3 size={20} /> Resumen por Año</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats}>
                      <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{backgroundColor: '#18181b', border: 'none', borderRadius: '10px'}} />
                      <Bar dataKey="total" radius={[5,5,0,0]}>
                        {stats.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.name === '2026' ? '#ef4444' : '#3b82f6'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <select onChange={e => setFiltroAnio(e.target.value)} className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm outline-none">
                    <option value="Todos">Todos los años</option>
                    {Array.from(new Set(faltantes.map(f => f.anio))).sort().map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                  <select onChange={e => setFiltroTipo(e.target.value)} className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm outline-none">
                    <option value="Todos">Todos los tipos</option>
                    {Array.from(new Set(faltantes.map(f => f.tipo))).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
             </div>

             {/* Tabla */}
             <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border dark:border-zinc-800 shadow-sm overflow-hidden">
                <div className="p-4 border-b dark:border-zinc-800 flex justify-between">
                  <span className="font-bold">Hallazgos: {filteredData.length}</span>
                  <button onClick={exportPDF} className="text-xs bg-zinc-900 dark:bg-blue-600 text-white px-3 py-1 rounded-lg flex items-center gap-2"><FileText size={14}/> PDF</button>
                </div>
                <div className="max-h-[450px] overflow-y-auto">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-800 sticky top-0">
                      <tr className="text-[10px] font-bold text-zinc-500 uppercase">
                        <th className="p-4">Faltante</th>
                        <th className="p-4">Tipo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-zinc-800">
                      {filteredData.map((f, i) => (
                        <tr key={i} className="hover:bg-blue-50/20">
                          <td className="p-4 font-mono text-red-500 font-bold">{f.formateado}</td>
                          <td className="p-4 text-xs">{f.tipo}</td>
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