import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Execute the installed database predicate, not a duplicate JavaScript rule.
describe("public catalog database access", () => {
  for (const table of ["vouchers", "talents"]) {
    it(`${table}: public readers see active rows, not hidden or unset rows`, () => {
      const predicate = execFileSync("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c",
        `SELECT qual FROM pg_policies WHERE schemaname='public' AND tablename='${table}' AND policyname='Public can read ${table}' AND cmd='SELECT' AND roles @> ARRAY['anon','authenticated']::name[];`,
      ], { encoding: "utf8" }).trim();
      expect(predicate).toBe("(active IS TRUE)");
      const visible = execFileSync("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c",
        `SELECT label FROM (VALUES ('active', true), ('hidden', false), ('unset', NULL::boolean)) AS fixtures(label, active) WHERE ${predicate};`,
      ], { encoding: "utf8" }).trim();
      expect(visible).toBe("active");
      const adminPolicy = execFileSync("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c",
        `SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='${table}' AND policyname='Admins manage ${table}' AND cmd='ALL' AND roles=ARRAY['authenticated']::name[] AND qual='has_role(auth.uid(), ''admin''::app_role)' AND with_check=qual;`,
      ], { encoding: "utf8" }).trim();
      expect(adminPolicy).toBe("1");
    });
  }
});