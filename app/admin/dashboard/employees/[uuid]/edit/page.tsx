"use client";

import { useParams } from "next/navigation";

import { EmployeeEditForm } from "@/components/employee-edit-form";

export default function EditEmployeePage() {
  const params = useParams<{ uuid: string }>();

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6 lg:py-10">
      <EmployeeEditForm uuid={params.uuid} />
    </main>
  );
}
