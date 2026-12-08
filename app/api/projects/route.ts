import { NextRequest } from "next/server";
import { crudHandlers } from "@/lib/crud";

const h = crudHandlers("projects", ["client_id","client_name","name","address","status","budget","start_date","end_date","progress","notes"]);
export const GET = () => h.list();
export const POST = (req: NextRequest) => h.create(req);
