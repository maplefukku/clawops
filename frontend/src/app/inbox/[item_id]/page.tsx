import { redirect } from "next/navigation";

type Props = { params: Promise<{ item_id: string }> };

export default async function InboxItemRoutePage({ params }: Props) {
  const { item_id } = await params;
  redirect(`/inbox?focus=${item_id}`);
}
