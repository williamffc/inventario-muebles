"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Bien {
  id: number;
  nro_item: number;
  placa: string;
  predio: string;
  edificio: string;
  piso: string;
  ambiente: string;
  descripcion: string;
  codigo_ant: string | null;
  placa_ant: string | null;
  obs_notas: string | null;
}

export default function VisorInventarioPDF() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [indiceActivo, setIndiceActivo] = useState(0);
  const refsCoincidencias = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    async function cargarBienes() {
      const { data, error } = await supabase
        .from("bienes_inventario")
        .select("*")
        .order("nro_item", { ascending: true });

      if (!error && data) {
        setBienes(data);
      }
      setCargando(false);
    }
    cargarBienes();
  }, []);

  // Contar cuántas veces aparece la palabra buscada en todo el documento
  const { totalCoincidencias, mapaOffsets } = useMemo(() => {
    const termino = busqueda.trim();
    if (!termino) return { totalCoincidencias: 0, mapaOffsets: {} as Record<string, number> };

    const escapado = termino.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapado, "gi");

    let contador = 0;
    const offsets: Record<string, number> = {};

    bienes.forEach((b) => {
      const campos: [string, string][] = [
        ["nro", String(b.nro_item ?? "")],
        ["placa", b.placa ?? ""],
        ["ambiente", b.ambiente ?? ""],
        ["desc", b.descripcion ?? ""],
        ["cod", `${b.codigo_ant ?? ""} ${b.placa_ant ?? ""}`],
        ["obs", b.obs_notas ?? ""],
      ];

      campos.forEach(([clave, texto]) => {
        offsets[`${b.id}-${clave}`] = contador;
        const matches = texto.match(regex);
        if (matches) contador += matches.length;
      });
    });

    return { totalCoincidencias: contador, mapaOffsets: offsets };
  }, [bienes, busqueda]);

  // Reiniciar al primer resultado cuando cambia el texto
  useEffect(() => {
    refsCoincidencias.current = [];
    setIndiceActivo(0);
  }, [busqueda]);

  // Hacer scroll suave hacia la coincidencia activa
  useEffect(() => {
    if (totalCoincidencias > 0 && refsCoincidencias.current[indiceActivo]) {
      refsCoincidencias.current[indiceActivo]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [indiceActivo, totalCoincidencias]);

  const irAnterior = () => {
    if (totalCoincidencias === 0) return;
    setIndiceActivo((prev) => (prev - 1 + totalCoincidencias) % totalCoincidencias);
  };

  const irSiguiente = () => {
    if (totalCoincidencias === 0) return;
    setIndiceActivo((prev) => (prev + 1) % totalCoincidencias);
  };

  // Resaltar cada palabra encontrada como marcador de PDF
  const resaltarTexto = (texto: string | null, claveUnica: string) => {
    const contenido = texto || "";
    const termino = busqueda.trim();
    if (!termino || !contenido) return contenido;

    const escapado = termino.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const partes = contenido.split(new RegExp(`(${escapado})`, "gi"));
    let localMatchIdx = 0;
    const baseOffset = mapaOffsets[claveUnica] ?? 0;

    return partes.map((parte, i) => {
      if (parte.toLowerCase() === termino.toLowerCase()) {
        const globalIdx = baseOffset + localMatchIdx;
        localMatchIdx++;
        const esActual = globalIdx === indiceActivo;

        return (
          <span
            key={i}
            ref={(el) => {
              refsCoincidencias.current[globalIdx] = el;
            }}
            className={
              esActual
                ? "bg-orange-500 text-white font-bold px-0.5 rounded shadow-sm ring-2 ring-orange-400"
                : "bg-yellow-300 text-slate-950 font-semibold px-0.5 rounded"
            }
          >
            {parte}
          </span>
        );
      }
      return parte;
    });
  };

  return (
    <div className="min-h-screen bg-slate-800 text-slate-900 pb-12">
      {/* Barra superior fija estilo lector PDF */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-700 px-3 py-2.5 shadow-lg">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center gap-2.5">
          <div className="flex items-center gap-2 text-white shrink-0 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2">
              <span className="bg-red-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">
                PDF
              </span>
              <span className="text-sm font-semibold tracking-tight">
                Tenencia de Bienes ({bienes.length})
              </span>
            </div>
            <button
              onClick={() => window.print()}
              className="sm:hidden text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-2.5 py-1 rounded"
            >
              Imprimir
            </button>
          </div>

          {/* Buscador con contador y flechas arriba/abajo */}
          <div className="flex items-center w-full bg-slate-800 border border-slate-600 focus-within:border-sky-400 rounded-lg px-2.5 py-1.5 gap-2">
            <svg
              className="w-4 h-4 text-slate-400 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
              />
            </svg>

            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.shiftKey ? irAnterior() : irSiguiente();
                }
              }}
              placeholder="Buscar en el documento (ej. MUEBLE, 1250622, SONY, SILLA...)"
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
            />

            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                title="Limpiar búsqueda"
                className="text-slate-400 hover:text-white text-xs px-1"
              >
                ✕
              </button>
            )}

            <div className="h-4 w-[1px] bg-slate-600 shrink-0" />

            {/* Contador de palabras encontradas */}
            <span className="text-xs font-mono text-slate-300 whitespace-nowrap px-1">
              {busqueda.trim()
                ? totalCoincidencias > 0
                  ? `${indiceActivo + 1} de ${totalCoincidencias}`
                  : "0 resultados"
                : `${bienes.length} ítems`}
            </span>

            {/* Flechas de navegación */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={irAnterior}
                disabled={totalCoincidencias === 0}
                title="Coincidencia anterior"
                className="p-1 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                </svg>
              </button>
              <button
                onClick={irSiguiente}
                disabled={totalCoincidencias === 0}
                title="Siguiente coincidencia"
                className="p-1 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          <button
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-sky-600 hover:bg-sky-500 text-white font-medium px-3 py-2 rounded-lg shrink-0 transition cursor-pointer"
          >
            Imprimir / PDF
          </button>
        </div>
      </header>

      {/* Hoja blanca estilo documento oficial A4/Carta */}
      <main className="max-w-5xl mx-auto mt-4 sm:mt-6 px-2 sm:px-4">
        <div className="bg-white shadow-2xl rounded-sm p-4 sm:p-8 border border-slate-300">
          {/* Encabezado oficial UMSA */}
          <div className="border-b-2 border-slate-900 pb-3 mb-4 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Universidad Mayor de San Andrés • Dirección Administrativa
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-950 uppercase mt-0.5">
                Listado de Tenencia de Bienes
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
                RESPONSABLE: <span className="font-normal">PABLO MAYORGA MIGUEL</span>{" "}
                <span className="text-slate-400 mx-1">|</span> CI:{" "}
                <span className="font-normal">2661769</span>
              </p>
            </div>
            <div className="text-xs text-slate-600 sm:text-right">
              <p>Predio: EDIFICIO ADMINISTRATIVO (HOY)</p>
              <p>Piso: PISO 1 • Total registros: {bienes.length}</p>
            </div>
          </div>

          {cargando ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              Cargando documento de inventario...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-400 text-[11px] sm:text-xs leading-snug">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-bold uppercase text-left">
                    <th className="border border-slate-400 px-2 py-2 w-10 text-center">N°</th>
                    <th className="border border-slate-400 px-2 py-2 w-20">Placa</th>
                    <th className="border border-slate-400 px-2 py-2 w-32">Ambiente</th>
                    <th className="border border-slate-400 px-2 py-2">Descripción del Bien</th>
                    <th className="border border-slate-400 px-2 py-2 w-36 hidden md:table-cell">
                      Cód / Placa Ant.
                    </th>
                    <th className="border border-slate-400 px-2 py-2 w-36">Obs. / Notas</th>
                  </tr>
                </thead>
                <tbody>
                  {bienes.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-sky-50/70 transition-colors odd:bg-white even:bg-slate-50/60"
                    >
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-slate-700">
                        {resaltarTexto(String(item.nro_item), `${item.id}-nro`)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {resaltarTexto(item.placa, `${item.id}-placa`)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-slate-700">
                        {resaltarTexto(item.ambiente, `${item.id}-ambiente`)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-slate-900">
                        {resaltarTexto(item.descripcion, `${item.id}-desc`)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 font-mono text-[10px] text-slate-600 hidden md:table-cell">
                        {resaltarTexto(
                          [item.codigo_ant, item.placa_ant].filter(Boolean).join(" / "),
                          `${item.id}-cod`
                        )}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-slate-700 italic">
                        {resaltarTexto(item.obs_notas, `${item.id}-obs`)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}