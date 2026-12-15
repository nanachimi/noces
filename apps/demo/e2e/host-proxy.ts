import http from "node:http";
import net from "node:net";

/**
 * A forward proxy for the end-to-end tests: browsers (WebKit does not resolve <slug>.localhost)
 * and Playwright's own requests (Node does not either) send every request here; it goes to the test
 * server with its Host header unchanged, so each wedding is reached at its own address.
 */
export function startHostProxy(port: number, target: { host: string; port: number }) {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    const upstream = http.request(
      { host: target.host, port: target.port, method: request.method, path: `${url.pathname}${url.search}`, headers: { ...request.headers, host: url.host } },
      (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.rawHeaders);
        answer.pipe(response);
      },
    );
    upstream.on("error", () => {
      response.writeHead(502);
      response.end();
    });
    request.pipe(upstream);
  });
  // Playwright's own requests open a tunnel (CONNECT): always to the test server, Host kept inside.
  server.on("connect", (request, client, head) => {
    const upstream = net.connect(target.port, target.host, () => {
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      if (head.length > 0) upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
    upstream.on("error", () => client.destroy());
    client.on("error", () => upstream.destroy());
  });
  return new Promise<http.Server>((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
