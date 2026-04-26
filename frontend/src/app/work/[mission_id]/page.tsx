import { redirect } from "next/navigation";

type Props = { params: Promise<{ mission_id: string }> };

export default async function MissionRoutePage({ params }: Props) {
  const { mission_id } = await params;
  redirect(`/work?id=${mission_id}`);
}
