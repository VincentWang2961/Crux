import { getServers } from "@/lib/servers";
import { SectionHeader } from "./section";
import { ServersStage } from "./servers-stage";

// Servers: the same rule and "$ command" header as the other sections, then the scroll-driven
// stage: the translucent globe and, beside it (below it on phones), the current connection,
// a few headline numbers and every server with its status. See servers-stage.tsx.
// Status is preset in lib/servers.ts until a status API is connected.
export async function GlobeSection() {
  const { servers, currentId } = await getServers();
  return (
    <section id="servers" aria-labelledby="servers-title" className="scroll-mt-8 border-t pt-8 md:pt-10">
      <SectionHeader id="servers" command="ls servers/" title="Servers" />
      <div className="mt-6 md:mt-8">
        <ServersStage servers={servers} currentId={currentId} />
      </div>
    </section>
  );
}
