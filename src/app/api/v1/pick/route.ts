import { connection } from "next/server";
import { apiDependencies } from "@/server/api/dependencies";
import { handlePick } from "@/server/api/handlers";

export async function GET(): Promise<Response> {
  await connection();
  return handlePick(apiDependencies);
}
