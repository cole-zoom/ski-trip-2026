import { getTrip } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { BudgetView } from "./BudgetView";

export default async function BudgetPage() {
  const { budget, expenses } = await getTrip();
  return (
    <>
      <PageHeader title="Budget" />
      <BudgetView budget={budget} expenses={expenses} />
    </>
  );
}
