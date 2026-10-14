import { requireChatGPTUser, chatGPTSignOutPath } from "./chatgpt-auth";
import Dashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireChatGPTUser("/");

  return (
    <Dashboard
      user={{ name: user.fullName ?? "Administrador", email: user.email }}
      signOutPath={chatGPTSignOutPath("/")}
    />
  );
}
