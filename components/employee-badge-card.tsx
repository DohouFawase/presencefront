"use client";

import { useEffect, useRef } from "react";
import { BrowserQRCodeSvgWriter } from "@zxing/browser";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Employee } from "@/types/admin";

type EmployeeBadgeCardProps = {
  employee: Employee;
  badgeQrPayload: string;
};

export function EmployeeBadgeCard({
  employee,
  badgeQrPayload,
}: EmployeeBadgeCardProps) {
  const qrCodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = qrCodeRef.current;

    if (!container) {
      return;
    }

    const qrCode = new BrowserQRCodeSvgWriter().write(
      badgeQrPayload,
      240,
      240,
    );
    qrCode.setAttribute("role", "img");
    qrCode.setAttribute(
      "aria-label",
      `Badge QR de ${employee.name} ${employee.last_name}`,
    );
    container.replaceChildren(qrCode);

    return () => container.replaceChildren();
  }, [badgeQrPayload, employee.last_name, employee.name]);

  return (
    <div
      id="employee-badge-print-root"
      className="flex flex-col items-center gap-4"
    >
      <article
        id="employee-badge-print-card"
        className="w-full max-w-sm rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Carte employé
          </p>
          <h3 className="mt-2 text-xl font-bold">
            {employee.name} {employee.last_name}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{employee.email}</p>
        </div>
        <div
          ref={qrCodeRef}
          className="mx-auto mt-4 flex size-60 items-center justify-center [&>svg]:size-full"
        />
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Présentez ce code à la borne pour pointer.
        </p>
      </article>
      <Button
        type="button"
        variant="outline"
        className="employee-badge-no-print"
        onClick={() => window.print()}
      >
        <Printer aria-hidden="true" />
        Imprimer la carte
      </Button>
    </div>
  );
}
