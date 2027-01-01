import type { Activity } from "@/lib/activity";
import { formatINR } from "@/lib/format";

const timestamp = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium",
});

function value(field: string, input: unknown) {
  if (input == null) return "—";
  if (typeof input === "boolean") return input ? "Yes" : "No";
  if (typeof input === "number" && field.endsWith("_paise")) return formatINR(input);
  return String(input);
}

function describe(log: Activity) {
  const changes = log.details?.changes ?? {};
  const fields = Array.isArray(log.details?.fields) ? log.details.fields : Object.keys(changes);
  return fields.filter(field => typeof field === "string").map(field => {
    const name = field.replace(/_paise$/, "").replace(/^is_/, "").replaceAll("_", " ");
    const pair = changes[field];
    if (!Array.isArray(pair)) return name;
    const [before, after] = pair;
    if (before == null || after == null) return name + " " + value(field, after ?? before);
    return name + " " + value(field, before) + " → " + value(field, after);
  }).join(" · ");
}

export function ActivityRows({ rows, expanded = false }: { rows: Activity[]; expanded?: boolean }) {
  return (
    <div className="divide-y divide-[#000000]/10">
      {rows.map(log => {
        const label = typeof log.details?.label === "string" ? log.details.label : "";
        const detail = expanded ? describe(log) : "";
        return (
          <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between text-xs gap-4">
            <div className="min-w-0 flex-1 break-words">
              <span className="font-extrabold uppercase text-[#D51519]">{log.action}</span>{" "}
              <span className="font-semibold">{log.entity_type.replaceAll("_", " ")}{label && " · " + label}</span>
              {detail && <p className="mt-1 text-[#000000]/70">{detail}</p>}
              {expanded && log.entity_id && <p className="mt-1 text-[#000000]/55 break-all">ID {log.entity_id}</p>}
            </div>
            <span className="text-[#000000]/55 break-words max-w-full">
              {log.actor_email ?? "System"} • <time dateTime={log.created_at}>{timestamp.format(new Date(log.created_at))} IST</time>
            </span>
          </div>
        );
      })}
    </div>
  );
}
