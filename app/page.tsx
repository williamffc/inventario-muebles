"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Bien {
  id: number;
  placa: string;
  ambiente: string;
  descripcion: string;
  observaciones: string;
  estado: string;
}

export default function InventarioMovil() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [editando, setEditando] = useState<Bien | null>(null);
  const [form, setForm] = useState({
    placa: "",
    ambiente: "SALA DE PRENSA",
    descripcion: "",
    observaciones: "",
    estado: "En uso",
  });

  const cargarBienes = async () => {
    const { data } = await supabase
      .from("bienes_inventario")
      .select("*")
      .order("id", { ascending: false });
    if (data) setBienes(data);
  };

  useEffect(() => {
    cargarBienes();
  }, []);

  const guardarBien = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.placa || !form.descripcion) return;

    if (editando) {
      await supabase.from("bienes_inventario").update(form).eq("id", editando.id);
      setEditando(null);
    } else {
      await supabase.from("bienes_inventario").insert([form]);
    }
    setForm({ placa: "", ambiente: "SALA DE PRENSA", descripcion: "", observaciones: "", estado: "En uso" });
    cargarBienes();
  };

  const iniciarEdicion = (b: Bien) => {
    setEditando(b);
    setForm({
      placa: b.placa,
      ambiente: b.ambiente || "",
      descripcion: b.descripcion,
      observaciones: b.observaciones || "",
      estado: b.estado || "En uso",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminarBien = async (id: number) => {
    if (!confirm("¿Eliminar este bien del inventario?")) return;
    await supabase.from("bienes_inventario").delete().eq("id", id);
    cargarBienes();
  };

  const filtrados = bienes.filter(
    (b) =>
      b.placa.toLowerCase().includes(busqueda.toLowerCase()) ||
      b.descripcion.toLowerCase().includes(busqueda.toLowerCase()) ||
      (b.observaciones && b.observaciones.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 max-w-xl mx-auto">
      <header className="mb-6 border-b border-slate-800 pb-4">
        <span className="text-xs uppercase tracking-wider text-sky-400 font-semibold">
          UMSA • Dirección Administrativa
        </span>
        <h1 className="text-xl font-bold mt-1">Tenencia de Bienes (Muebles)</h1>
        <p className="text-xs text-slate-400">Resp: Pablo Mayorga Miguel • {filtrados.length} ítems</p>
      </header>

      {/* Formulario Crear / Editar */}
      <form onSubmit={guardarBien} className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-6 space-y-3">
        <h2 className="text-sm font-semibold text-sky-300">
          {editando ? `Editando Placa #${editando.placa}` : "+ Registrar Nuevo Bien"}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Placa (ej. 1200498)"
            value={form.placa}
            onChange={(e) => setForm({ ...form, placa: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            required
          />
          <select
            value={form.estado}
            onChange={(e) => setForm({ ...form, estado: e.target.value })}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value="En uso">En uso</option>
            <option value="Mantenimiento">Mantenimiento</option>
            <option value="Para baja">Para baja</option>
          </select>
        </div>
        <input
          placeholder="Descripción del mueble"
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          required
        />
        <input
          placeholder="Observaciones / Asignado a..."
          value={form.observaciones}
          onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button type="submit" className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-medium py-2 rounded-lg text-sm">
            {editando ? "Guardar Cambios" : "Agregar al Inventario"}
          </button>
          {editando && (
            <button
              type="button"
              onClick={() => {
                setEditando(null);
                setForm({ placa: "", ambiente: "SALA DE PRENSA", descripcion: "", observaciones: "", estado: "En uso" });
              }}
              className="bg-slate-700 px-3 py-2 rounded-lg text-sm"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Buscador rápido */}
      <input
        type="search"
        placeholder="Buscar por placa, mueble o responsable..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm mb-4 focus:outline-none focus:border-sky-500"
      />

      {/* Lista de Tarjetas para Celular */}
      <div className="space-y-3">
        {filtrados.map((item) => (
          <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="bg-sky-950 text-sky-300 border border-sky-800 text-xs font-mono px-2.5 py-0.5 rounded-full">
                PLACA: {item.placa}
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-300">
                {item.estado}
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-snug">{item.descripcion}</p>
            {item.observaciones && (
              <p className="text-xs text-amber-300/90 bg-amber-950/30 px-2.5 py-1 rounded">
                Obs: {item.observaciones}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-800/80 text-xs">
              <button onClick={() => iniciarEdicion(item)} className="text-sky-400 hover:underline">
                Editar
              </button>
              <button onClick={() => eliminarBien(item.id)} className="text-rose-400 hover:underline">
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}