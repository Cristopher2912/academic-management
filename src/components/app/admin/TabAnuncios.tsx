"use client";
// Publicar un anuncio dispara la regeneración ISR de /anuncios (revalidateTag en la API).
import { useState } from "react";
import Link from "next/link";
import { useMutacion, enviarJson } from "@/lib/query/hooks";
import { Card, CardTitulo } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function TabAnuncios() {
  const [titulo, setTitulo] = useState("");
  const [contenido, setContenido] = useState("");
  const publicar = useMutacion("anuncios", (d: object) => enviarJson("/api/anuncios", "POST", d), "Anuncio publicado. /anuncios se regenerará en la próxima visita.");

  return (
    <Card className="flex max-w-2xl flex-col gap-3">
      <CardTitulo>Publicar anuncio</CardTitulo>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          publicar.mutate({ titulo, contenido }, { onSuccess: () => { setTitulo(""); setContenido(""); } });
        }}
      >
        <Input label="Título" required minLength={5} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <div className="flex flex-col gap-1">
          <label htmlFor="contenido-anuncio" className="text-sm font-medium">Contenido</label>
          <textarea
            id="contenido-anuncio"
            required
            minLength={10}
            rows={4}
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            className="rounded-control border border-border bg-surface p-3 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Button type="submit" cargando={publicar.isPending} className="self-start">Publicar</Button>
      </form>
      <Link href="/anuncios" target="_blank" className="text-sm text-brand-700 underline dark:text-brand-100">
        Abrir /anuncios (ISR) en otra pestaña
      </Link>
    </Card>
  );
}
