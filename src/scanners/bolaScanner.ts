import axios from "axios";
import { Scanner, ScanTarget, Vulnerability } from "../utils/types";

// Resource endpoints with ID patterns to test
const RESOURCE_ENDPOINTS = [
  "/users",
  "/orders",
  "/accounts",
  "/profile",
  "/documents",
  "/invoices",
  "/records",
];

// IDs to probe — tests sequential access
const TEST_IDS = [1, 2, 3, 99, 100];

export const bolaScanner: Scanner = {
  id: "API1:2023",
  name: "Broken Object Level Authorization",
  description:
    "Tests if endpoints expose other users' data by manipulating resource IDs",

  async run(target: ScanTarget): Promise<Vulnerability[]> {
    const vulnerabilities: Vulnerability[] = [];
    const timeout = target.timeout ?? 5000;
    const checked = new Set<string>(); // avoid duplicate reports

    for (const endpoint of RESOURCE_ENDPOINTS) {
      const successfulIds: number[] = [];
      const responseSamples: string[] = [];

      for (const id of TEST_IDS) {
        const url = `${target.baseUrl}${endpoint}/${id}`;
        if (checked.has(url)) continue;
        checked.add(url);

        try {
          const res = await axios.get(url, {
            timeout,
            validateStatus: () => true,
            headers: { ...target.headers },
          });

          // If we get 200 with a body — data is accessible
          if (res.status === 200 && res.data) {
            successfulIds.push(id);

            // Grab a small sample of what was exposed
            const sample = JSON.stringify(res.data).slice(0, 120);
            responseSamples.push(`ID ${id}: ${sample}`);
          }
        } catch {
          // unreachable — skip
        }
      }

      // BOLA exists if multiple different IDs all return data
      // (means no ownership check — anyone can access anyone's resource)
      if (successfulIds.length >= 2) {
        vulnerabilities.push({
          id: "API1:2023",
          name: "Broken Object Level Authorization — Unauthorized Resource Access",
          severity: "critical",
          endpoint: `${target.baseUrl}${endpoint}/{id}`,
          description:
            `${endpoint}/{id} returns data for ${successfulIds.length} different IDs with no ownership validation. ` +
            `Any authenticated (or unauthenticated) user can access any other user's data ` +
            `simply by changing the ID in the URL.`,
          evidence:
            `IDs that returned data: [${successfulIds.join(", ")}]\n` +
            `Samples:\n${responseSamples.slice(0, 2).join("\n")}`,
          remediation:
            "Always verify the requesting user owns the resource before returning it. " +
            "Example: if (resource.userId !== req.user.id) return res.status(403). " +
            "Never rely on the client to send the correct user ID — derive it from the verified JWT token. " +
            "Use indirect object references (UUIDs) instead of sequential integers.",
        });
      }
    }

    return vulnerabilities;
  },
};