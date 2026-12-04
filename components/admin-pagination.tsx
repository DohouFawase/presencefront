"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/types/admin";

type AdminPaginationProps = {
  meta?: PaginationMeta | null;
  onPageChange: (page: number) => void;
};

export function AdminPagination({
  meta,
  onPageChange,
}: AdminPaginationProps) {
  if (
    !meta ||
    !Number.isFinite(meta.last_page) ||
    !Number.isFinite(meta.current_page) ||
    !Number.isFinite(meta.total) ||
    meta.last_page <= 1
  ) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Page {meta.current_page} sur {meta.last_page} · {meta.total} résultat
        {meta.total === 1 ? "" : "s"}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={meta.current_page <= 1}
          onClick={() => onPageChange(meta.current_page - 1)}
        >
          Précédent
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPageChange(meta.current_page + 1)}
        >
          Suivant
        </Button>
      </div>
    </div>
  );
}
