import { supabase } from "@/lib/supabase";
import { genAI, MODEL } from "@/lib/gemini";

/* eslint-disable @typescript-eslint/no-explicit-any */
const obj = (properties: Record<string, any>, required: string[] = []) => ({ type: "object", properties, required }) as any;
const str = (description?: string) => ({ type: "string", description });
const num = (description?: string) => ({ type: "number", description });

export const toolDeclarations = [
  { name: "save_business_profile", description: "Save what you learned about the user's business so you remember it in future chats. Set onboarded=true once you know trade, province and typical projects.",
    parameters: obj({ trade: str("e.g. electrician, GC, drywall"), province: str("Canadian province code, e.g. ON"), services: str(), typical_projects: str(), preferences: str("tone, units, markup, suppliers, etc."), onboarded: { type: "boolean" } }) },
  { name: "list_projects", description: "List the user's projects.", parameters: obj({}) },
  { name: "create_project", description: "Create a project.", parameters: obj({ name: str(), client_name: str(), address: str(), budget: num() }, ["name"]) },
  { name: "list_material_lists", description: "List the user's saved material takeoff lists (without items).", parameters: obj({}) },
  { name: "create_material_list", description: "Create a material takeoff list (levantamento de materiais) for a project. Include realistic quantities with units; unit_price is an ESTIMATE in CAD (0 if unknown).",
    parameters: obj({ title: str(), project_name: str(), notes: str(), items: { type: "array", items: obj({ name: str(), quantity: num(), unit: str("ea, m, m2, ft, box, kg..."), unit_price: num() }, ["name", "quantity", "unit"]) } }, ["title", "items"]) },
  { name: "add_receipt", description: "Log an expense receipt.", parameters: obj({ vendor: str(), category: str("Materials|Labor|Equipment|Tools|Fuel|Other"), amount: num(), project_name: str(), receipt_date: str("YYYY-MM-DD") }, ["vendor", "amount"]) },
  { name: "list_receipts", description: "List recent receipts.", parameters: obj({}) },
  { name: "web_research", description: "Search the web for current information (code requirements, product specs, supplier info, typical prices, regulations). Use for anything that needs up-to-date facts.", parameters: obj({ query: str() }, ["query"]) },
];

export const toolLabels: Record<string, string> = {
  save_business_profile: "Saved business profile", create_project: "Created project",
  create_material_list: "Created material list", add_receipt: "Logged receipt", web_research: "Researched the web",
  list_projects: "Read projects", list_material_lists: "Read material lists", list_receipts: "Read receipts",
};

const s = (v: unknown, max = 300) => String(v ?? "").slice(0, max);
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export async function runTool(email: string, name: string, a: Record<string, any>): Promise<any> {
  switch (name) {
    case "save_business_profile": {
      const row = {
        ...(a.trade != null && { trade: s(a.trade) }), ...(a.province != null && { province: s(a.province, 40) }),
        ...(a.services != null && { services: s(a.services, 600) }), ...(a.typical_projects != null && { typical_projects: s(a.typical_projects, 600) }),
        ...(a.preferences != null && { preferences: s(a.preferences, 600) }), ...(a.onboarded != null && { onboarded: !!a.onboarded }),
        updated_at: new Date().toISOString(),
      };
      const { data: ex } = await supabase.from("assistant_profiles").select("id").eq("user_email", email).single();
      const r = ex ? await supabase.from("assistant_profiles").update(row).eq("user_email", email) : await supabase.from("assistant_profiles").insert({ ...row, user_email: email });
      return r.error ? { error: r.error.message } : { ok: true };
    }
    case "list_projects": {
      const { data } = await supabase.from("projects").select("id,name,client_name,status,budget,progress").eq("user_email", email).order("created_at", { ascending: false });
      return { projects: data ?? [] };
    }
    case "create_project": {
      const { data, error } = await supabase.from("projects").insert({ user_email: email, name: s(a.name, 120), client_name: s(a.client_name, 120), address: s(a.address, 200), budget: n(a.budget) }).select().single();
      return error ? { error: error.message } : { ok: true, id: data.id };
    }
    case "list_material_lists": {
      const { data } = await supabase.from("material_lists").select("id,title,project_name,total,source,created_at").eq("user_email", email).order("created_at", { ascending: false });
      return { lists: data ?? [] };
    }
    case "create_material_list": {
      const items = (Array.isArray(a.items) ? a.items : []).slice(0, 200).map((i: any) => ({ name: s(i.name, 120), quantity: n(i.quantity), unit: s(i.unit, 20), unit_price: n(i.unit_price) }));
      const total = items.reduce((t: number, i: any) => t + i.quantity * i.unit_price, 0);
      const { data, error } = await supabase.from("material_lists").insert({ user_email: email, title: s(a.title, 120), project_name: s(a.project_name, 120), notes: s(a.notes, 1000), items, total, source: "ai" }).select().single();
      return error ? { error: error.message } : { ok: true, id: data.id, items: items.length, total };
    }
    case "add_receipt": {
      const { data, error } = await supabase.from("receipts").insert({ user_email: email, vendor: s(a.vendor, 120), category: s(a.category || "Materials", 30), amount: n(a.amount), project_name: s(a.project_name, 120), receipt_date: s(a.receipt_date, 10) || new Date().toISOString().slice(0, 10) }).select().single();
      return error ? { error: error.message } : { ok: true, id: data.id };
    }
    case "list_receipts": {
      const { data } = await supabase.from("receipts").select("vendor,category,amount,project_name,receipt_date,status").eq("user_email", email).order("created_at", { ascending: false });
      return { receipts: (data ?? []).slice(0, 30) };
    }
    case "web_research": {
      try {
        const model = genAI.getGenerativeModel({ model: MODEL, tools: [{ googleSearch: {} } as any] });
        const r = await model.generateContent(`Answer concisely with concrete facts and note the source or jurisdiction when relevant (Canada focus unless told otherwise): ${s(a.query, 400)}`);
        return { answer: r.response.text().slice(0, 4000) };
      } catch (e: any) {
        return { error: "Web research unavailable: " + (e?.message ?? "unknown"), note: "Answer from general knowledge and say it is unverified." };
      }
    }
    default:
      return { error: "Unknown tool" };
  }
}
