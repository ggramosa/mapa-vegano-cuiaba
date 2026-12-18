import { db } from "@/db";
import { listPlaces } from "@/lib/data";
import { Explorer } from "./explorer";
import { Topbar } from "./topbar";

// Página estática: é regerada quando alguém avalia ou quando o painel muda um lugar (revalidatePath),
// e de hora em hora por garantia.
export const revalidate = 3600;

export default async function Home() {
  const places = await listPlaces(db);
  return (
    <>
      <Topbar />
      <main>
        <h1 className="sr-only">Guia Vegano de Cuiabá</h1>
        <Explorer places={places} />
      </main>
    </>
  );
}
