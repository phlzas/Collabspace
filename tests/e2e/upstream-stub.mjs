import http from "node:http";

const HOST = "127.0.0.1";
const PORT = 4001;
const TOKEN = "e2e-token";

const user = {
  id: "usr-001",
  name: "Aban Oubtalaat",
  email: "abanoubtalaat555@gmail.com",
  role: "Team Member",
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${HOST}:${PORT}`);
  response.setHeader("Content-Type", "application/json");

  if (request.method === "GET" && url.pathname === "/api/v1/auth/me") {
    const authorized = request.headers.authorization === `Bearer ${TOKEN}`;
    response.statusCode = authorized ? 200 : 401;
    response.end(
      JSON.stringify(
        authorized
          ? { success: true, message: "OK", data: { authenticated: true, user, role: user.role } }
          : { success: false, message: "Unauthorized", data: null },
      ),
    );
    return;
  }

  response.statusCode = 404;
  response.end(JSON.stringify({ success: false, message: "Not found", data: null }));
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`Mock upstream listening on http://${HOST}:${PORT}\n`);
});
