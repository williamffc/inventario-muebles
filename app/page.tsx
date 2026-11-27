"use client";

import { useEffect, useMemo, useState } from "react";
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

export default function ConsultaInventarioUMSA() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("TODOS");
  const [bienSeleccionado, setBienSeleccionado] = useState<Bien | null>(null);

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

  const bienesFiltrados = useMemo(() => {
    return bienes.filter((b) => {
      const desc = (b.descripcion || "").toUpperCase();

      if (categoria === "MUEBLES") {
        const esMueble =
          desc.includes("MUEBLE") ||
          desc.includes("SILLA") ||
          desc.includes("SILLON") ||
          desc.includes("ESCRITORIO") ||
          desc.includes("MESA") ||
          desc.includes("CASILLERO") ||
          desc.includes("MAMPARA");
        if (!esMueble) return false;
      } else if (categoria === "COMPUTACION") {
        const esComp =
          desc.includes("CPU") ||
          desc.includes("COMPUTACION") ||
          desc.includes("COMPUTACIÓN") ||
          desc.includes("MONITOR") ||
          desc.includes("IMPRESORA") ||
          desc.includes("ROUTER") ||
          desc.includes("ACCESS POINT") ||
          desc.includes("TABLETA") ||
          desc.includes("PROYECTOR");
        if (!esComp) return false;
      } else if (categoria === "AUDIOVISUAL") {
        const esAV =
          desc.includes("CAMARA") ||
          desc.includes("TELEVISOR") ||
          desc.includes("MICROFONO") ||
          desc.includes("GRABADOR") ||
          desc.includes("VHS") ||
          desc.includes("AUDIOBOX") ||
          desc.includes("DVD");
        if (!esAV) return false;
      }

      const q = busqueda.trim().toLowerCase();
      if (!q) return true;

      return (
        String(b.nro_item).includes(q) ||
        (b.placa || "").toLowerCase().includes(q) ||
        (b.placa_ant || "").toLowerCase().includes(q) ||
        (b.codigo_ant || "").toLowerCase().includes(q) ||
        (b.ambiente || "").toLowerCase().includes(q) ||
        (b.descripcion || "").toLowerCase().includes(q) ||
        (b.obs_notas || "").toLowerCase().includes(q)
      );
    });
  }, [bienes, busqueda, categoria]);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans pb-12">
      {/* Encabezado blanco institucional */}
      <header className="bg-white border-b border-gray-200 shadow-xs sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-blue-800 uppercase">
                Universidad Mayor de San Andrés • Dirección Administrativa
              </p>
              <h1 className="text-xl font-bold text-gray-900">
                Listado de Tenencia de Bienes
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Responsable: <strong className="text-gray-700">Pablo Mayorga Miguel</strong> • CI: 2661769 • Edificio HOY (Piso 1)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
                Mostrando {bienesFiltrados.length} de {bienes.length} bienes
              </span>
              <button
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Imprimir
              </button>
            </div>
          </div>

          {/* Buscador limpio */}
          <div className="mt-3 relative">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por N° de placa, descripción, marca, ambiente o encargado..."
              className="w-full pl-9 pr-9 py-2.5 text-sm bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3 top-3"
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
            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-700 px-1"
              >
                ✕
              </button>
            )}
          </div>

          {/* Pestañas rápidas por tipo de bien */}
          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1">
            {[
              { id: "TODOS", label: "Todos" },
              { id: "MUEBLES", label: "Muebles y Sillas" },
              { id: "COMPUTACION", label: "Computación" },
              { id: "AUDIOVISUAL", label: "Cámaras y Audio/Video" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoria(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  categoria === tab.id
                    ? "bg-blue-800 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Tabla blanca tipo documento */}
      <main className="max-w-5xl mx-auto px-3 sm:px-4 mt-5">
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
          {cargando ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Cargando inventario desde la nube...
            </div>
          ) : bienesFiltrados.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-500">
              No se encontraron bienes con "{busqueda}".
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-semibold text-gray-600 uppercase">
                    <th className="py-3 px-3 w-12 text-center">N°</th>
                    <th className="py-3 px-3 w-24">Placa</th>
                    <th className="py-3 px-3">Descripción del Bien</th>
                    <th className="py-3 px-3 w-40 hidden sm:table-cell">Ambiente / Notas</th>
                    <th className="py-3 px-3 w-20 text-center">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-xs sm:text-sm">
                  {bienesFiltrados.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setBienSeleccionado(item)}
                      className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 text-center text-gray-500 font-medium">
                        {item.nro_item}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-blue-900 whitespace-nowrap">
                        {item.placa}
                      </td>
                      <td className="py-3 px-3 text-gray-800">
                        <p className="line-clamp-2">{item.descripcion}</p>
                        {item.obs_notas && (
                          <span className="inline-block sm:hidden mt-1 text-[11px] text-gray-500">
                            Nota: {item.obs_notas}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-600 hidden sm:table-cell">
                        <p className="font-medium text-gray-700">{item.ambiente}</p>
                        {item.obs_notas && (
                          <p className="text-gray-500 mt-0.5">{item.obs_notas}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBienSeleccionado(item);
                          }}
                          title="Ver ficha completa"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-800 transition cursor-pointer"
                        >
                          {/* Ícono de Ojo */}
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                            />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Modal blanco con la ficha detallada al tocar el Ojo */}
      {bienSeleccionado && (
        <div
          onClick={() => setBienSeleccionado(null)}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-gray-200 overflow-hidden"
          >
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-blue-800 uppercase">
                  Ítem N° {bienSeleccionado.nro_item}
                </span>
                <h2 className="text-lg font-bold text-gray-900 font-mono">
                  Placa: {bienSeleccionado.placa}
                </h2>
              </div>
              <button
                onClick={() => setBienSeleccionado(null)}
                className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-gray-900 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase">
                  Descripción Completa
                </p>
                <p className="text-gray-800 mt-1 leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-200">
                  {bienSeleccionado.descripcion}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  <p className="text-gray-400 font-semibold uppercase">Ambiente</p>
                  <p className="text-gray-800 font-medium mt-0.5">
                    {bienSeleccionado.ambiente}
                  </p>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  <p className="text-gray-400 font-semibold uppercase">Ubicación</p>
                  <p className="text-gray-800 font-medium mt-0.5">
                    {bienSeleccionado.edificio} • {bienSeleccionado.piso}
                  </p>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  <p className="text-gray-400 font-semibold uppercase">Placa Anterior</p>
                  <p className="text-gray-800 font-mono mt-0.5">
                    {bienSeleccionado.placa_ant || "—"}
                  </p>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  <p className="text-gray-400 font-semibold uppercase">Código Antiguo</p>
                  <p className="text-gray-800 font-mono mt-0.5 break-all">
                    {bienSeleccionado.codigo_ant || "—"}
                  </p>
                </div>
              </div>

              <div className="bg-amber-50/70 p-3 rounded-lg border border-amber-200 text-xs">
                <p className="text-amber-800 font-semibold uppercase">
                  Observaciones / Asignado a
                </p>
                <p className="text-gray-800 mt-0.5">
                  {bienSeleccionado.obs_notas || "Sin observaciones registradas"}
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setBienSeleccionado(null)}
                className="px-4 py-2 bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cerrar ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}