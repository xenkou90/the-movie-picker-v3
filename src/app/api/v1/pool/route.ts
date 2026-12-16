import { connection } from "next/server";
import { apiDependencies } from "@/server/api/dependencies";
import { handlePool } from "@/server/api/handlers";

export async function GET(request: Request): Promise<Response> {
  await connection();
  return handlePool(apiDependencies, request);
}
