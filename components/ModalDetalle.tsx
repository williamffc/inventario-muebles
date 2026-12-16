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
  const [confirmando, setConfirmando] = useState(false);

  const [editNroItem, setEditNroItem] = useState(String(bien.nro_item ?? ""));
  const [editPlaca, setEditPlaca] = useState(bien.placa || "");
  const [editPredio, setEditPredio] = useState(bien.predio || "");
  const [editEdificio, setEditEdificio] = useState(bien.edificio || "");
  const [editPiso, setEditPiso] = useState(bien.piso || "");
  const [editAmbiente, setEditAmbiente] = useState(bien.ambiente || "");
  const [editDescripcion, setEditDescripcion] = useState(bien.descripcion || "");
  const [editCodigoAnt, setEditCodigoAnt] = useState(bien.codigo_ant || "");
  const [editPlacaAnt, setEditPlacaAnt] = useState(bien.placa_ant || "");
  const [editObs, setEditObs] = useState(bien.obs_notas || "");
  const [editDeBaja, setEditDeBaja] = useState(Boolean(bien.de_baja));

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
    setConfirmando(false);
    setEditNroItem(String(bien.nro_item ?? ""));
    setEditPlaca(bien.placa || "");
    setEditPredio(bien.predio || "");
    setEditEdificio(bien.edificio || "");
    setEditPiso(bien.piso || "");
    setEditAmbiente(bien.ambiente || "");
    setEditDescripcion(bien.descripcion || "");
    setEditCodigoAnt(bien.codigo_ant || "");
    setEditPlacaAnt(bien.placa_ant || "");
    setEditObs(bien.obs_notas || "");
    setEditDeBaja(Boolean(bien.de_baja));
    setArchivoFoto(null);
    setPreviewFoto(bien.foto_url || null);
  };

  const confirmarYGuardar = async () => {
    setGuardando(true);
    try {
      let urlFinal = bien.foto_url;

      if (archivoFoto) {
        const ext = archivoFoto.name.split(".").pop() || "jpg";
        const nombreArchivo = `item-${editNroItem || bien.nro_item}-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("fotos-bienes")
          .upload(nombreArchivo, archivoFoto, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("fotos-bienes")
          .getPublicUrl(nombreArchivo);

        urlFinal = publicUrlData.publicUrl;
      }

      const nroNumerico = parseInt(editNroItem, 10) || bien.nro_item;

      const datosActualizados = {
        nro_item: nroNumerico,
        placa: editPlaca.trim(),
        predio: editPredio.trim(),
        edificio: editEdificio.trim(),
        piso: editPiso.trim(),
        ambiente: editAmbiente.trim(),
        descripcion: editDescripcion.trim(),
        codigo_ant: editCodigoAnt.trim() || null,
        placa_ant: editPlacaAnt.trim() || null,
        obs_notas: editObs.trim() || null,
        foto_url: urlFinal,
        de_baja: editDeBaja,
      };

      const { error: updateError } = await supabase
        .from("bienes_inventario")
        .update(datosActualizados)
        .eq("id", bien.id);

      if (updateError) throw updateError;

      onActualizado({
        ...bien,
        ...datosActualizados,
      });

      setConfirmando(false);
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
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-blue-800 uppercase">
                {modoEdicion ? "Editando Registro" : `Ítem N° ${bien.nro_item}`}
              </span>
              {bien.de_baja && !modoEdicion && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-800 border border-red-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                  Dado de baja
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900 font-mono">
              Placa: {bien.placa}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!modoEdicion && (
              <button
                type="button"
                onClick={() => setModoEdicion(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg border border-amber-300 transition cursor-pointer"
              >
                Editar / Foto
              </button>
            )}
            <button
              type="button"
              onClick={onCerrar}
              className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-gray-900 flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Cuerpo */}
        <div className="p-5 space-y-4 text-sm max-h-[72vh] overflow-y-auto">
          {/* Aviso si está dado de baja */}
          {bien.de_baja && !modoEdicion && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
              <span>
                <strong>Bien dado de baja:</strong> Este activo figura en trámite o resolución de baja y no requiere fotografía activa.
              </span>
            </div>
          )}

          {/* Control de estado en modo edición */}
          {modoEdicion && (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-gray-800">Estado del activo</p>
                <p className="text-gray-500">Marca si el bien fue dado de baja</p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-red-700">
                <input
                  type="checkbox"
                  checked={editDeBaja}
                  onChange={(e) => setEditDeBaja(e.target.checked)}
                  className="w-4 h-4 accent-red-600 rounded"
                />
                <span>Dado de baja</span>
              </label>
            </div>
          )}

          {/* Fotografía */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-1.5">
              Fotografía del Bien
            </p>

            {previewFoto ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={previewFoto}
                  alt={`Bien placa ${bien.placa}`}
                  className="w-full max-h-60 object-contain bg-gray-100"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center text-xs text-gray-400">
                {bien.de_baja
                  ? "Bien dado de baja (sin fotografía requerida)."
                  : "Este bien aún no tiene fotografía registrada."}
              </div>
            )}

            {modoEdicion && (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-xs font-semibold cursor-pointer transition">
                  <span>📷 Tomar foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={manejarSeleccionFoto}
                    className="hidden"
                  />
                </label>

                <label className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 rounded-lg text-xs font-semibold cursor-pointer transition">
                  <span>🖼️ Galería / Archivo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={manejarSeleccionFoto}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          {/* N° Ítem y Placa */}
          {modoEdicion && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                <label className="text-gray-500 font-semibold uppercase block">
                  N° de Ítem
                </label>
                <input
                  type="number"
                  value={editNroItem}
                  onChange={(e) => setEditNroItem(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded font-semibold"
                />
              </div>
              <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                <label className="text-gray-500 font-semibold uppercase block">
                  Placa Actual
                </label>
                <input
                  type="text"
                  value={editPlaca}
                  onChange={(e) => setEditPlaca(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded font-mono font-bold"
                />
              </div>
            </div>
          )}

          {/* Descripción */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase">
              Descripción Completa
            </p>
            {modoEdicion ? (
              <textarea
                rows={4}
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

          {/* Ubicación completa */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">Predio</p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editPredio}
                  onChange={(e) => setEditPredio(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded"
                />
              ) : (
                <p className="text-gray-800 font-medium mt-0.5">
                  {bien.predio || "—"}
                </p>
              )}
            </div>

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
                  {bien.ambiente || "—"}
                </p>
              )}
            </div>

            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">Edificio</p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editEdificio}
                  onChange={(e) => setEditEdificio(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded"
                />
              ) : (
                <p className="text-gray-800 font-medium mt-0.5">
                  {bien.edificio || "—"}
                </p>
              )}
            </div>

            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">Piso</p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editPiso}
                  onChange={(e) => setEditPiso(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded"
                />
              ) : (
                <p className="text-gray-800 font-medium mt-0.5">
                  {bien.piso || "—"}
                </p>
              )}
            </div>

            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">
                Placa Anterior
              </p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editPlacaAnt}
                  onChange={(e) => setEditPlacaAnt(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded font-mono"
                />
              ) : (
                <p className="text-gray-800 font-mono mt-0.5">
                  {bien.placa_ant || "—"}
                </p>
              )}
            </div>

            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              <p className="text-gray-400 font-semibold uppercase">
                Código Antiguo
              </p>
              {modoEdicion ? (
                <input
                  type="text"
                  value={editCodigoAnt}
                  onChange={(e) => setEditCodigoAnt(e.target.value)}
                  className="w-full mt-1 p-1.5 text-xs bg-white border border-gray-300 rounded font-mono"
                />
              ) : (
                <p className="text-gray-800 font-mono mt-0.5 break-all">
                  {bien.codigo_ant || "—"}
                </p>
              )}
            </div>
          </div>

          {/* Observaciones */}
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

          {/* Cuadro de confirmación */}
          {confirmando && (
            <div className="p-3.5 rounded-xl bg-amber-100 border-2 border-amber-400 text-xs text-amber-950 space-y-2.5">
              <p className="font-bold text-sm">
                ¿Estás seguro de editar este bien?
              </p>
              <p>
                Se actualizarán los datos del <strong>Ítem N° {editNroItem}</strong> (Placa{" "}
                <span className="font-mono font-bold">{editPlaca}</span>) directamente en la base de datos.
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => setConfirmando(false)}
                  className="px-3 py-1.5 bg-white border border-amber-400 hover:bg-amber-50 text-amber-950 font-semibold rounded-lg cursor-pointer"
                >
                  Volver a revisar
                </button>
                <button
                  type="button"
                  disabled={guardando}
                  onClick={confirmarYGuardar}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold rounded-lg cursor-pointer shadow-xs"
                >
                  {guardando ? "Guardando..." : "Sí, aceptar y guardar"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pie del modal */}
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
          {modoEdicion ? (
            !confirmando && (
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
                  onClick={() => setConfirmando(true)}
                  className="px-4 py-2 bg-blue-800 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Guardar cambios
                </button>
              </>
            )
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