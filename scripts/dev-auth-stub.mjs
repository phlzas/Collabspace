import http from "node:http";
import { pathToFileURL } from "node:url";

const HOST = "127.0.0.1";
const PORT = 4001;
const API_PREFIX = "/api/v1";
const TOKEN = "e2e-token";
const EMAIL = "abanoubtalaat555@gmail.com";
const PASSWORD = "NewPassword123";

const user = Object.freeze({
  id: "usr-001",
  name: "Aban Oubtalaat",
  email: EMAIL,
  role: "Team Member",
});

const projects = Object.freeze([
  Object.freeze({
    id: "prj-001",
    name: "Collabspace Launch",
    description: "Coordinate the competition build",
    status: "active",
  }),
  Object.freeze({
    id: "prj-002",
    name: "Mobile Experience",
    description: "Responsive screens and navigation",
    status: "planning",
  }),
]);

const tasks = Object.freeze([
  Object.freeze({
    id: "tsk-001",
    title: "Implement authentication",
    description: "Sign-in flow and session cookies",
    status: "Pending",
    priority: "High",
    due_date: "2026-11-30",
  }),
  Object.freeze({
    id: "tsk-002",
    title: "Build project overview",
    description: "Project details screen",
    status: "In Progress",
    priority: "Medium",
    due_date: "2026-12-05",
  }),
]);

const fixtures = Object.freeze({
  [`${API_PREFIX}/dashboard`]: { stats: { pending_tasks: 2 }, projects, tasks },
  [`${API_PREFIX}/projects`]: projects,
  [`${API_PREFIX}/tasks/kanban`]: tasks,
  [`${API_PREFIX}/notifications/unread-count`]: { count: 0 },
});

function ok(data) {
  return { success: true, message: "OK", data };
}

function send(response, status, body) {
  response.statusCode = status;
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (cause) {
    if (cause instanceof SyntaxError) return {};
    throw cause;
  }
}

async function handleRequest(request, response) {
  response.setHeader("Content-Type", "application/json");
  const path = new URL(request.url ?? "/", `http://${HOST}`).pathname;

  try {
    if (request.method === "POST" && path === `${API_PREFIX}/auth/login`) {
      const body = await readJson(request);
      if (body.email === EMAIL && body.password === PASSWORD) {
        send(response, 200, ok({ token: TOKEN, user }));
        return;
      }
      send(response, 401, {
        success: false,
        message: "Email or password is incorrect.",
        data: null,
        errors: [{ field: "email", message: "Email or password is incorrect." }],
      });
      return;
    }

    if (request.method === "GET" && path === `${API_PREFIX}/auth/me`) {
      if (request.headers.authorization === `Bearer ${TOKEN}`) {
        send(response, 200, ok({ authenticated: true, user, role: user.role }));
        return;
      }
      send(response, 401, { success: false, message: "Unauthorized", data: null });
      return;
    }

    if (request.method === "GET" && Object.hasOwn(fixtures, path)) {
      send(response, 200, ok(fixtures[path]));
      return;
    }

    send(response, 404, { success: false, message: "Not found", data: null });
  } catch (cause) {
    if (!(cause instanceof Error)) throw cause;
    send(response, 500, { success: false, message: "Dev auth stub error", data: null });
  }
}

/** Creates an unstarted upstream stub; the caller owns listen() and close(). */
export function createDevAuthStub() {
  return http.createServer(handleRequest);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createDevAuthStub();
  server.listen(PORT, HOST, () => {
    process.stdout.write(`Dev auth stub listening on http://${HOST}:${PORT}\n`);
  });
}
