import type { GearItem } from "@/lib/site-data";
import { DeviceArt } from "./device-art";

// One row per device: the line drawing, then the name, what it is and its specs.
// Phones stack them; from `sm` the drawing sits on the left; from `lg` the specs get a column of their own.
export function DeviceList({ items }: { items: GearItem[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((d, i) => (
        <li
          key={i}
          data-draw
          className="grid items-center gap-4 border-t py-6 first:border-t-0 first:pt-0 sm:grid-cols-[13rem_1fr] sm:gap-8 lg:grid-cols-[14rem_14rem_1fr] 2xl:grid-cols-[16rem_16rem_1fr]"
        >
          <DeviceArt art={d.art} className="mx-auto w-full max-w-[15rem] sm:max-w-none" />
          <div className="reveal" style={{ "--i": i } as React.CSSProperties}>
            <p className="font-mono text-xs text-muted-foreground">{d.kind}</p>
            <h3 className="mt-1 text-base font-semibold tracking-tight">{d.name}</h3>
          </div>
          {d.specs.length > 0 && (
            <dl
              className="reveal grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm sm:col-start-2 lg:col-start-auto"
              style={{ "--i": i + 0.5 } as React.CSSProperties}
            >
              {d.specs.map((s, j) => (
                <div key={j} className="contents">
                  <dt className="font-mono text-xs leading-5 text-muted-foreground">{s.label}</dt>
                  <dd className="leading-5">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}
