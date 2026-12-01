"use client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export function ConfirmarEliminar({
  texto,
  abierto,
  cargando,
  onCancelar,
  onConfirmar,
}: {
  texto: string;
  abierto: boolean;
  cargando: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  return (
    <Modal abierto={abierto} onCerrar={onCancelar} titulo="Confirmar eliminación">
      <p>{texto}</p>
      <p className="mt-1 text-sm text-muted">Esta acción no se puede deshacer.</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button variante="secundario" onClick={onCancelar}>Cancelar</Button>
        <Button variante="peligro" cargando={cargando} onClick={onConfirmar}>Eliminar</Button>
      </div>
    </Modal>
  );
}
