const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Course = require("./models/Course");
const Student = require("./models/Student");
const Attendance = require("./models/Attendance");
const intelligence = require("./services/studentIntelligence");

test("faculty login, scope and register corrections with simulated database", async t => {
  t.mock.method(intelligence, "updateStudentIntelligence", async () => {});
  const app = require("./server");
  process.env.JWT_SECRET = require("node:crypto").randomBytes(32).toString("hex");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const course = "a".repeat(24);
  const teacher = "b".repeat(24);
  const admin = jwt.sign({ id: "admin" }, process.env.JWT_SECRET);
  let account;
  t.mock.method(User, "findById", id => ({ select: () => id === "admin" ?
    { _id: id, role: "Admin" } : account }));
  t.mock.method(User, "create", async data => { account = { ...data, _id: teacher }; });
  t.mock.method(User, "findOne", async () => account);
  function call(path, token, method = "GET", body) {
    return fetch(base + path, { method, headers: { "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
  }
  const credentials = { name: "Test", email: "test@example.org", password: "Sample-test-123" };
  assert.equal((await call("faculty/portal")).status, 401);
  assert.equal((await call("faculty/portal", admin)).status, 403);
  assert.equal((await call("faculty/accounts", admin, "POST", credentials)).status, 201);
  assert.equal(account.role, "Faculty");
  assert.ok(await bcrypt.compare(credentials.password, account.password));
  const { token } = await (await call("auth/login", null, "POST", credentials)).json();
  assert.ok(token);
  for (const path of ["fees", "faculty/manage", "students", "student-portal/dashboard", "announcements"]) {
    assert.equal((await call(path, token)).status, 403, path);
  }
  t.mock.method(Course, "findOne", async q => {
    assert.equal(q.facultyId, teacher);
    assert.equal(q.isActive, true);
    return q._id === course ? { _id: course, roster: ["S1"], courseCode: "CS" } : null;
  });
  t.mock.method(Student, "findOne", async q => {
    assert.deepEqual(q._id.$in, ["S1"]);
    return q.studentId === "S1" ? { _id: "S1" } : null;
  });
  const writes = [];
  t.mock.method(Attendance, "updateOne", async (filter, update, options) => {
    assert.equal(options.upsert, true);
    assert.equal(update.$set.markedBy, teacher);
    writes.push({ filter, status: update.$set.status });
  });
  t.mock.method(Attendance, "aggregate", async () => [{ percentage: 100 }]);
  t.mock.method(Student, "updateOne", async () => {});
  const path = "faculty/courses/" + course;
  const entry = { date: "2025-02-28", status: "Present", studentId: "S1" };
  assert.equal((await call("faculty/courses/" + teacher, token)).status, 403);
  assert.equal((await call("faculty/courses/" + teacher, token, "PUT", entry)).status, 403);
  assert.equal((await call(path, token, "PUT", { ...entry, studentId: "S2" })).status, 403);
  assert.equal((await call(path, token, "PUT", { ...entry, date: "2025-02-30" })).status, 400);
  assert.equal(writes.length, 0);
  assert.equal((await call(path, token, "PUT", entry)).status, 200);
  assert.equal((await call(path, token, "PUT", { ...entry, status: "Absent" })).status, 200);
  assert.deepEqual(writes[0].filter, writes[1].filter);
  assert.equal(writes[1].status, "Absent");
  assert.equal((await call("session", token)).status, 204);
  const accountPath = "faculty/accounts/" + teacher;
  const confirmation = { email: credentials.email };
  let assigned = false;
  let deletions = 0;
  t.mock.method(Course, "exists", async filter => {
    assert.equal(filter.facultyId, teacher);
    return assigned;
  });
  t.mock.method(User, "deleteOne", async filter => {
    assert.equal(filter.role, "Faculty");
    assert.equal(filter.isActive, false);
    assert.equal(filter._id, teacher);
    const matches = account.isActive === false && filter.email === account.email;
    if (matches) deletions++;
    return { deletedCount: Number(matches) };
  });
  assert.equal((await call(accountPath, token, "DELETE", confirmation)).status, 403);
  assert.equal((await call(accountPath, admin, "DELETE", {})).status, 400);
  assert.equal((await call(accountPath, admin, "DELETE", confirmation)).status, 409);
  account.isActive = false;
  const disabled = await call("session", token);
  assert.equal(disabled.status, 403);
  assert.equal((await disabled.json()).code, "ACCOUNT_DISABLED");
  assert.equal((await call(path, token, "PUT", entry)).status, 403);
  assigned = true;
  assert.equal((await call(accountPath, admin, "DELETE", confirmation)).status, 409);
  assigned = false;
  assert.equal((await call(accountPath, admin, "DELETE", { email: "other@example.org" })).status, 409);
  assert.equal(deletions, 0);
  assert.equal((await call(accountPath, admin, "DELETE", confirmation)).status, 200);
  assert.equal(deletions, 1);
});
