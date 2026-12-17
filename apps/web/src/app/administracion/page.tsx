import { redirect } from "next/navigation";

/** Mantiene la URL en español para acceder al panel de administración. */
export default function AdministrationPage() {
  redirect("/admin");
}
