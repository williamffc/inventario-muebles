"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { Bien } from "../types/inventario";
import ModalDetalle from "../components/ModalDetalle";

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

      if (categoria === "ACTIVOS") {
        if (b.de_baja) return false;
      } else if (categoria === "BAJA") {
        if (!b.de_baja) return false;
      } else if (categoria === "MUEBLES") {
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
      } else if (categoria === "CONFOTO") {
        if (!b.foto_url) return false;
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
        (b.obs_notas || "").toLowerCase().includes(q) ||
        (b.de_baja && "baja".includes(q))
      );
    });
  }, [bienes, busqueda, categoria]);

  const totalDeBaja = useMemo(
    () => bienes.filter((b) => Boolean(b.de_baja)).length,
    [bienes]
  );

  const totalActivos = bienes.length - totalDeBaja;

  const totalConFotoActivos = useMemo(
    () => bienes.filter((b) => !b.de_baja && Boolean(b.foto_url)).length,
    [bienes]
  );

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans pb-12">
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

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
                {totalActivos} activos • {totalDeBaja} de baja
              </span>
              <button
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Imprimir
              </button>
            </div>
          </div>

          <div className="mt-3 relative">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por N° de placa, descripción, marca, ambiente o escribir 'baja'..."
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

          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1">
            {[
              { id: "TODOS", label: `Todos (${bienes.length})` },
              { id: "ACTIVOS", label: `Activos (${totalActivos})` },
              { id: "BAJA", label: `De Baja (${totalDeBaja})` },
              { id: "MUEBLES", label: "Muebles y Sillas" },
              { id: "COMPUTACION", label: "Computación" },
              { id: "AUDIOVISUAL", label: "Cámaras y Audio/Video" },
              { id: "CONFOTO", label: `Con Foto (${totalConFotoActivos}/${totalActivos})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoria(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  categoria === tab.id
                    ? tab.id === "BAJA"
                      ? "bg-red-700 text-white"
                      : "bg-blue-800 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 mt-5">
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
          {cargando ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Cargando inventario desde la nube...
            </div>
          ) : bienesFiltrados.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-500">
              No se encontraron bienes con esos filtros.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-semibold text-gray-600 uppercase">
                    <th className="py-3 px-3 w-12 text-center">N°</th>
                    <th className="py-3 px-3 w-28">Placa</th>
                    <th className="py-3 px-3">Descripción del Bien</th>
                    <th className="py-3 px-3 w-44 hidden sm:table-cell">Ambiente / Estado</th>
                    <th className="py-3 px-3 w-24 text-center">Detalle / Foto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-xs sm:text-sm">
                  {bienesFiltrados.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setBienSeleccionado(item)}
                      className={`transition-colors cursor-pointer ${
                        item.de_baja
                          ? "bg-red-50/40 hover:bg-red-50/80"
                          : "hover:bg-blue-50/50"
                      }`}
                    >
                      <td className="py-3 px-3 text-center text-gray-500 font-medium">
                        {item.nro_item}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold whitespace-nowrap">
                        <span className={item.de_baja ? "text-red-800" : "text-blue-900"}>
                          {item.placa}
                        </span>
                        {item.de_baja && (
                          <span className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-red-100 text-red-700 border border-red-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            De baja
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-gray-800">
                        <p className={`line-clamp-2 ${item.de_baja ? "text-gray-600" : ""}`}>
                          {item.descripcion}
                        </p>
                        {item.obs_notas && (
                          <span className="inline-block sm:hidden mt-1 text-[11px] text-gray-500">
                            Nota: {item.obs_notas}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-600 hidden sm:table-cell">
                        <p className="font-medium text-gray-700">{item.ambiente}</p>
                        {item.de_baja ? (
                          <p className="text-red-700 font-semibold mt-0.5 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600 inline-block" />
                            Dado de baja
                          </p>
                        ) : (
                          item.obs_notas && (
                            <p className="text-gray-500 mt-0.5">{item.obs_notas}</p>
                          )
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {item.foto_url && (
                            <span
                              title="Tiene fotografía adjunta"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBienSeleccionado(item);
                            }}
                            title="Ver foto y ficha completa"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-800 transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {bienSeleccionado && (
        <ModalDetalle
          bien={bienSeleccionado}
          onCerrar={() => setBienSeleccionado(null)}
          onActualizado={(actualizado) => {
            setBienes((prev) =>
              prev.map((b) => (b.id === actualizado.id ? actualizado : b))
            );
            setBienSeleccionado(actualizado);
          }}
        />
      )}
    </div>
  );
}