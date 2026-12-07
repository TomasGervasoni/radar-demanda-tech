import type { Metadata } from "next";
import { MyProfile } from "@/components/MyProfile";

export const metadata: Metadata = { title: "Mi perfil", robots: { index: false } };

export default function ProfilePage() {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Mi perfil</h1>
      <MyProfile />
    </section>
  );
}
