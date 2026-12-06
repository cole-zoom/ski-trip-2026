import { getTrip } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { GroceryList } from "./GroceryList";

export default async function GroceriesPage() {
  const { groceries } = await getTrip();
  const left = groceries.filter((g) => !g.checked).length;
  return (
    <>
      <PageHeader title="Groceries">
        <span className="text-[13px] text-muted">{left ? `${left} to get` : groceries.length ? "All set" : ""}</span>
      </PageHeader>
      <GroceryList items={groceries} />
    </>
  );
}
