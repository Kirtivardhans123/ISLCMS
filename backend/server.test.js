const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("./server");

test("production bundle and API routing without a database", async t => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const get = path => fetch("http://127.0.0.1:" + server.address().port + path);
  for (const path of ["/", "/dashboard", "/student-portal/change-password"]) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /<app-root/);
  }
  assert.equal((await get("/healthz")).status, 503);
  assert.equal((await get("/api/missing")).status, 404);
  for (const route of ["leads", "admissions", "courses", "exams", "fees", "placements",
    "hostel", "announcements", "analytics", "students", "student-portal/profile"]) {
    assert.equal((await get("/api/" + route)).status, 401, route);
  }
});
