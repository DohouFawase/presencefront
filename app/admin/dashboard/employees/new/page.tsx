import { EmployeeCreateForm } from "@/components/employee-create-form";

export default function NewEmployeePage() {
  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6 lg:py-10">
      <EmployeeCreateForm />
    </main>
  );
}
