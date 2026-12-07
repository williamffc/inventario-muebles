"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Bien } from "../types/inventario";

interface ModalDetalleProps {
  bien: Bien;
  onCerrar: () => void;
  onActualizado: (bienActualizado: Bien) => void;
}

export default function ModalDetalle({
  bien,
  onCerrar,
  onActualizado,
}: ModalDetalleProps) {
  const [modoEdicion, setModoEdicion] = useState(false);
  const [editAmbiente, setEditAmbiente] = useState(bien.ambiente || "");
  const [editDescripcion, setEditDescripcion] = useState(bien.descripcion || "");
  const [editObs, setEditObs] = useState(bien.obs_notas || "");
  const [archivoFoto, setArchivoFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | null>(
    bien.foto_url || null
  );
  const [guardando, setGuardando] = useState(false);

  const manejarSeleccionFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setArchivoFoto(file);
    setPreviewFoto(URL.createObjectURL(file));
  };

  const cancelarEdicion = () => {
    setModoEdicion(false);
    setEditAmbiente(bien.ambiente || "");
    setEditDescripcion(bien.descripcion || "");
    setEditObs(bien.obs_notas || "");
    setArchivoFoto(null);
    setPreviewFoto(bien.foto_url || null);
  };

  const guardarCambios = async () => {
    setGuardando(true);
    try {
      let urlFinal = bien.foto_url;

      if (archivoFoto) {
        const ext = archivoFoto.name.split(".").pop() || "jpg";
        const nombreArchivo = `item-${bien.nro_item}-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("fotos-bienes")
          .upload(nombreArchivo, archivoFoto, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("fotos-bienes")
          .getPublicUrl(nombreArchivo);

        urlFinal = publicUrlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("bienes_inventario")
        .update({
          ambiente: editAmbiente,
          descripcion: editDescripcion,
          obs_notas: editObs || null,
          foto_url: urlFinal,
        })
        .eq("id", bien.id);

      if (updateError) throw updateError;

      onActualizado({
        ...bien,
        ambiente: editAmbiente,
        descripcion: editDescripcion,
        obs_notas: editObs || null,
        foto_url: urlFinal,
      });
      setModoEdicion(false);
      setArchivoFoto(null);
    } catch (err) {
      console.error(err);
      alert("Error al guardar. Verifica que ejecutaste el SQL en Supabase.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      onClick={onCerrar}
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-gray-200 overflow-hidden"
      >
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-800 uppercase">
              Ítem N° {bien.nro_item}
            </span>
            <h2 className="text-lg font-bold text-gray-900 font-mono">
              Placa: {bien.placa}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!modoEdicion && (
              <button
                onClick={() => setModoEdicion(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg border border-amber-300 transition cursor-pointer"
              >
                Editar / Foto
              </button>
            )}
            <button
              onClick={onCerrar}
              className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-gray-900 flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Cuerpo */}
        <div className="p-5 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-1.5">
              Fotografía del Bien
            </p>

            {previewFoto ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={previewFoto}
                  alt={`Bien placa ${bien.placa}`}
                  className="w-full max-h-64 object-contain bg-gray-100"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-xs text-gray-400">
                Este bien aún no tiene fotografía registrada.
              </div>
            )}

            {modoEdicion && (
              <label className="mt-2.5 flex items-center justify-center gap-2 w-full py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-xs font-semibold cursor-pointer transition">
                <span>
                  {previewFoto
                    ? "Cambiar / Tomar nueva foto"
                    : "Tomar o subir foto del bien"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={manejarSeleccionFoto}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase">
              Descripción Completa
            </p>
            {modoEdicion ? (
              <textarea
                rows={3}
                value={editDescripcion}
                onChange={(e) => setEditDescripcion(e.target.value)}
                className="w-full mt-1 p-2.5 text-xs text-gray-900 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            ) : (
              <p className="text-gray-800 mt-1 leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs">
                {bien.descripcion}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">Ambiente</p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editAmbiente}
                  onChange={(e) => setEditAmbiente(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded"
                />
              ) : (
                <p className="text-gray-800 font-medium mt-0.5">
                  {bien.ambiente}
                </p>
              )}
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">Ubicación</p>
              <p className="text-gray-800 font-medium mt-0.5">
                {bien.edificio} • {bien.piso}
              </p>
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">
                Placa Anterior
              </p>
              <p className="text-gray-800 font-mono mt-0.5">
                {bien.placa_ant || "—"}
              </p>
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">
                Código Antiguo
              </p>
              <p className="text-gray-800 font-mono mt-0.5 break-all">
                {bien.codigo_ant || "—"}
              </p>
            </div>
          </div>

          <div className="bg-amber-50/70 p-3 rounded-lg border border-amber-200 text-xs">
            <p className="text-amber-800 font-semibold uppercase">
              Observaciones / Asignado a
            </p>
            {modoEdicion ? (
              <input
                type="text"
                value={editObs}
                onChange={(e) => setEditObs(e.target.value)}
                placeholder="Ej. Sala de Prensa / Lic. Mayorga"
                className="w-full mt-1 p-1.5 text-xs bg-white border border-amber-300 rounded"
              />
            ) : (
              <p className="text-gray-800 mt-0.5">
                {bien.obs_notas || "Sin observaciones registradas"}
              </p>
            )}
          </div>
        </div>

        {/* Botones inferiores */}
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
          {modoEdicion ? (
            <>
              <button
                type="button"
                disabled={guardando}
                onClick={cancelarEdicion}
                className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={guardando}
                onClick={guardarCambios}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {guardando ? "Guardando..." : "Guardar cambios"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Cerrar ficha
            </button>
          )}
        </div>
      </div>
    </div>
  );
}