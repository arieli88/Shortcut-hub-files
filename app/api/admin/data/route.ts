import { env } from "@/lib/env";
import { admin } from "@/lib/session";
import { getHub } from "@/lib/store";
import { REPO, BRANCH, configured, listMedia } from "@/lib/github";
import { allowedIds, botConfigured, botUsername } from "@/lib/telegram";

export const GET = admin(async () => {
  const [hub, media, bot] = await Promise.all([getHub(true), configured() ? listMedia() : [], botUsername()]);
  return Response.json({
    ...hub, media, repo: REPO, branch: BRANCH, github: configured(),
    bot: { token: botConfigured(), username: bot, ids: allowedIds(), secret: Boolean(env("TELEGRAM_WEBHOOK_SECRET")) },
  });
});
