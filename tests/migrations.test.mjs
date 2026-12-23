import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const migration = (name) => readFileSync(new URL(`../deployment/research/${name}.sql`, import.meta.url), "utf8");

test("las migraciones 0004 a 0006 conservan pagos, entregas y consultas con claves foráneas activas (como D1)", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const name of ["0001", "0002", "0003"]) db.exec(migration(name));
  db.exec(`INSERT INTO research_payments VALUES ('cs_test_1', 'a', 'taller', 1);
    INSERT INTO research_deliveries VALUES ('cs_test_1', 'https://invoice.stripe.com/i/x', 1, 2, 'mail');
    INSERT INTO consult_requests (id, created_at, ip_hash, name, email, project_type, budget, description)
      VALUES ('c1', 1, 'h', 'n', 'e', 'consultoria', '<1000', 'd')`);
  // La consola de D1 recibe cada migración en una sola línea.
  const oneLine = (name) => migration(name).split("\n").filter((line) => !/^\s*--/.test(line)).join(" ");
  for (const name of ["0004", "0005", "0006"]) {
    db.exec("BEGIN");
    db.exec(oneLine(name));
    db.exec("COMMIT");
  }
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM research_deliveries").get().n, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM research_payments").get().n, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM consult_requests").get().n, 1);
  assert.equal(db.prepare("SELECT name FROM sqlite_master WHERE name = 'research_deliveries_keep'").get(), undefined);
  db.prepare("INSERT INTO research_payments VALUES ('in_1', 'a', 'plus', 2)").run();
  db.prepare("INSERT INTO consult_requests (id, created_at, ip_hash, name, email, project_type, budget, description) VALUES ('c2', 1, 'h', 'n', 'e', 'personas', '<1000', 'd')").run();
  assert.throws(() => db.prepare("DELETE FROM research_payments WHERE checkout_session = 'cs_test_1'").run(), /FOREIGN KEY/);
});
