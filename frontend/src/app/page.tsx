import { redirect } from "next/navigation";
import { pmState } from "@/lib/mock-pm-state";

export default function Page() {
  redirect(pmState.activeGoalId ? `/goals/${pmState.activeGoalId}` : "/goals/new");
}
