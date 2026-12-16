"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { Bien } from "../types/inventario";
import ModalDetalle from "../components/ModalDetalle";

interface UsuarioAdmin {
  id: number;
  usuario: string;
  nombre: string;
}

export default function ConsultaInventarioUMSA() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("TODOS");
  const [bienSeleccionado, setBienSeleccionado] = useState<Bien | null>(null);

  // Sesión obligatoria al entrar (valida contra tabla `usuarios` en Supabase)
  const [usuarioActivo, setUsuarioActivo] = useState<UsuarioAdmin | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const [usuarioInput, setUsuarioInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [errorLogin, setErrorLogin] = useState("");
  const [validandoLogin, setValidandoLogin] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const guardado = window.localStorage.getItem("tvu_usuario_activo");
      if (guardado) {
        try {
          setUsuarioActivo(JSON.parse(guardado));
        } catch {
          window.localStorage.removeItem("tvu_usuario_activo");
        }
      }
    }
    setVerificandoSesion(false);
  }, []);

  useEffect(() => {
    if (!usuarioActivo) return;

    async function cargarBienes() {
      setCargando(true);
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
  }, [usuarioActivo]);

  const iniciarSesion = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidandoLogin(true);
    setErrorLogin("");

    try {
      const { data, error } = await supabase
        .from("usuarios")
        .select("id, usuario, nombre")
        .eq("usuario", usuarioInput.trim())
        .eq("contrasena", passwordInput)
        .eq("activo", true)
        .maybeSingle();

      if (error || !data) {
        setErrorLogin("Usuario o contraseña incorrectos (verifica la tabla usuarios en Supabase).");
      } else {
        setUsuarioActivo(data);
        setUsuarioInput("");
        setPasswordInput("");
        if (typeof window !== "undefined") {
          window.localStorage.setItem("tvu_usuario_activo", JSON.stringify(data));
        }
      }
    } catch {
      setErrorLogin("Error al consultar la tabla usuarios.");
    } finally {
      setValidandoLogin(false);
    }
  };

  const cerrarSesion = () => {
    setBienSeleccionado(null);
    setUsuarioActivo(null);
    setUsuarioInput("");
    setPasswordInput("");
    setErrorLogin("");
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("tvu_usuario_activo");
    }
  };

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

  const porcentajeFotos =
    totalActivos > 0 ? Math.round((totalConFotoActivos / totalActivos) * 100) : 0;

  if (verificandoSesion) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Cargando acceso...
      </div>
    );
  }

  // PANTALLA DE LOGIN OBLIGATORIA AL ENTRAR
  if (!usuarioActivo) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0B3B8C] via-[#1D4ED8] to-[#D31E32]" />

        <div className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={iniciarSesion}
            className="bg-white rounded-2xl max-w-sm w-full shadow-lg border border-slate-200 overflow-hidden"
          >
            <div className="p-6 space-y-5">
              <div className="flex flex-col items-center text-center space-y-2">
                <img
                  src="/LOGOTIPO%20-%20TVU.png"
                  alt="Logo TVU - Educando con ciencia"
                  className="h-14 w-auto object-contain"
                />
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#0B3B8C] uppercase">
                    Televisión Universitaria • UMSA
                  </p>
                  <h1 className="text-lg font-bold text-slate-900">
                    Inventario y Tenencia de Bienes
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Inicia sesión con tu cuenta registrada
                  </p>
                </div>
              </div>

              {errorLogin && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#D31E32] font-medium">
                  {errorLogin}
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Usuario
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={usuarioInput}
                    onChange={(e) => setUsuarioInput(e.target.value)}
                    placeholder="admin"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3B8C]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3B8C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={validandoLogin}
                className="w-full py-2.5 text-xs font-bold text-white bg-[#0B3B8C] hover:bg-blue-800 disabled:opacity-50 rounded-xl transition cursor-pointer shadow-xs"
              >
                {validandoLogin ? "Verificando..." : "Ingresar al Sistema"}
              </button>
            </div>
          </form>
        </div>

        <footer className="py-3 text-center text-[11px] text-slate-400">
          Responsable: Pablo Mayorga Miguel • Edificio HOY (Piso 1)
        </footer>
      </div>
    );
  }

  // PÁGINA PRINCIPAL DEL INVENTARIO (SOLO VISIBLE TRAS INICIAR SESIÓN)
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0B3B8C] via-[#1D4ED8] to-[#D31E32]" />

      <header className="bg-white border-b border-slate-200 shadow-xs sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="shrink-0 bg-white rounded-xl border border-slate-100 p-1.5 shadow-2xs">
                <img
                  src="/LOGOTIPO%20-%20TVU.png"
                  alt="Logo TVU - Educando con ciencia"
                  className="h-11 sm:h-12 w-auto object-contain"
                />
              </div>

              <div>
                <span className="text-[11px] font-bold tracking-wider text-[#0B3B8C] uppercase">
                  Televisión Universitaria • UMSA
                </span>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                  Inventario y Tenencia de Bienes
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Responsable:{" "}
                  <strong className="text-slate-700">Pablo Mayorga Miguel</strong> • Edificio HOY (Piso 1)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="font-semibold text-[#0B3B8C]">
                  {totalActivos} activos
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-[#D31E32]">
                  {totalDeBaja} de baja
                </span>
              </div>

              <button
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition cursor-pointer"
              >
                🖨️ Imprimir
              </button>

              <button
                onClick={cerrarSesion}
                title={`Cerrar sesión (${usuarioActivo.nombre})`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#D31E32] hover:bg-red-700 rounded-xl transition cursor-pointer shadow-2xs"
              >
                <span>Salir</span>
                <span className="text-[11px] font-normal opacity-90">
                  ({usuarioActivo.usuario})
                </span>
              </button>
            </div>
          </div>

          {!cargando && totalActivos > 0 && (
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-3">
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                Registro fotográfico:
              </span>
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#0B3B8C] to-[#D31E32] transition-all duration-500 rounded-full"
                  style={{ width: `${porcentajeFotos}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-[#0B3B8C] whitespace-nowrap">
                {totalConFotoActivos}/{totalActivos} ({porcentajeFotos}%)
              </span>
            </div>
          )}

          <div className="mt-3 relative">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por N° de placa, descripción, marca, ambiente o escribir 'baja'..."
              className="w-full pl-9 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3B8C] focus:border-transparent transition"
            />
            <svg
              className="w-4 h-4 text-slate-400 absolute left-3 top-3"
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
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-700 px-1 cursor-pointer"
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
            ].map((tab) => {
              const activo = categoria === tab.id;
              const esBaja = tab.id === "BAJA";
              return (
                <button
                  key={tab.id}
                  onClick={() => setCategoria(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    activo
                      ? esBaja
                        ? "bg-[#D31E32] text-white shadow-2xs"
                        : "bg-[#0B3B8C] text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 mt-5">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          {cargando ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Cargando inventario de TVU desde la nube...
            </div>
          ) : bienesFiltrados.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No se encontraron bienes con esos filtros.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-3 w-12 text-center">N°</th>
                    <th className="py-3 px-3 w-28">Placa</th>
                    <th className="py-3 px-3">Descripción del Bien</th>
                    <th className="py-3 px-3 w-44 hidden sm:table-cell">Ambiente / Estado</th>
                    <th className="py-3 px-3 w-24 text-center">Ficha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-xs sm:text-sm">
                  {bienesFiltrados.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setBienSeleccionado(item)}
                      className={`transition-colors cursor-pointer ${
                        item.de_baja
                          ? "bg-red-50/35 hover:bg-red-50/75"
                          : "hover:bg-blue-50/40"
                      }`}
                    >
                      <td className="py-3 px-3 text-center text-slate-500 font-semibold">
                        {item.nro_item}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold whitespace-nowrap">
                        <span className={item.de_baja ? "text-[#D31E32]" : "text-[#0B3B8C]"}>
                          {item.placa}
                        </span>
                        {item.de_baja && (
                          <span className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-sans font-bold bg-red-100 text-[#D31E32] border border-red-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#D31E32]" />
                            De baja
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-800">
                        <p className={`line-clamp-2 ${item.de_baja ? "text-slate-500" : ""}`}>
                          {item.descripcion}
                        </p>
                        {item.obs_notas && (
                          <span className="inline-block sm:hidden mt-1 text-[11px] text-slate-500">
                            Nota: {item.obs_notas}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 hidden sm:table-cell">
                        <p className="font-semibold text-slate-700">{item.ambiente}</p>
                        {item.de_baja ? (
                          <p className="text-[#D31E32] font-semibold mt-0.5 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#D31E32] inline-block" />
                            Dado de baja
                          </p>
                        ) : (
                          item.obs_notas && (
                            <p className="text-slate-500 mt-0.5">{item.obs_notas}</p>
                          )
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBienSeleccionado(item);
                          }}
                          title={
                            item.foto_url
                              ? "Ver ficha (ya tiene fotografía)"
                              : "Ver ficha del bien"
                          }
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition cursor-pointer ${
                            item.foto_url
                              ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-blue-100 hover:text-[#0B3B8C]"
                          }`}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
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