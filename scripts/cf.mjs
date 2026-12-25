/**
 * Обёртка над opennextjs-cloudflare: включает сборку под Workers одинаково на
 * Windows и в CI. Использование: node scripts/cf.mjs build|preview|deploy
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const [command, ...args] = process.argv.slice(2);
if (!["build", "preview", "deploy"].includes(command)) {
  console.error("Использование: node scripts/cf.mjs build|preview|deploy");
  process.exit(1);
}
// OpenNext вшивает .env в сборку: локальные ключи и адрес БД ушли бы в production.
if (command === "deploy" && existsSync(".env") && !process.env.CI) {
  console.error("Деплой с локальным .env запрещён: его значения попадут в Worker.");
  console.error("Публикуйте через GitHub Actions (.github/workflows/deploy.yml).");
  process.exit(1);
}

const result = spawnSync("npx", ["opennextjs-cloudflare", command, ...args], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DEPLOY_TARGET: "cloudflare" },
});
process.exit(result.status ?? 1);