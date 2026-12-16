import { connection } from "next/server";
import { apiDependencies } from "@/server/api/dependencies";
import { handleHealth } from "@/server/api/handlers";

export async function GET(): Promise<Response> {
  await connection();
  return handleHealth(apiDependencies);
}
