import "./hub.css";
import { Hub } from "@/components/Hub";
import { getHub } from "@/lib/store";
import { botUsername } from "@/lib/telegram";
import { cdnUrl } from "@/lib/github";

export default async function Home() {
  const [hub, bot] = await Promise.all([getHub(), botUsername()]);
  return <Hub cats={hub.cats} items={hub.items} bot={bot} cdn={cdnUrl("")} />;
}
