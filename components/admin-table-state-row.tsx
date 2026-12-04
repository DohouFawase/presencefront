import { TableCell, TableRow } from "@/components/ui/table";

type AdminTableStateRowProps = {
  colSpan: number;
  error?: string;
  loading?: boolean;
};

export function AdminTableStateRow({
  colSpan,
  error,
  loading,
}: AdminTableStateRowProps) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className="h-24 text-center text-sm text-muted-foreground"
        role={error ? "alert" : loading ? "status" : undefined}
      >
        {error ?? (loading ? "Chargement des données…" : "Aucune donnée.")}
      </TableCell>
    </TableRow>
  );
}
