import { connection } from "next/server";
import { apiDependencies } from "@/server/api/dependencies";
import { handleMovie } from "@/server/api/handlers";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/v1/movies/[id]">,
): Promise<Response> {
  await connection();
  const { id } = await context.params;
  return handleMovie(apiDependencies, id);
}
