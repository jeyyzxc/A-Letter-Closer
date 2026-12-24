import { S3Client } from "@aws-sdk/client-s3";
import { objects } from "../../server/storage.mjs";
import { createServer, request } from "node:http";
import { once } from "node:events";

export function client(endpoint) {
  return objects(
    new S3Client({
      endpoint,
      region: "us-east-1",
      forcePathStyle: true,
      maxAttempts: 1,
      credentials: {
        accessKeyId: "fixture",
        secretAccessKey: "synthetic-only",
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    }),
  );
}

// A loopback transport double. Real AWS SDK signing and HTTP transfer, no
// hosted credentials. This does not implement provider signature verification.
export async function gateway() {
  const files = new Map(),
    state = { files, fail: false, port: null, direct: 0 };
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, "http://localhost");
    const [, bucket, ...parts] = u.pathname.split("/"),
      key = parts.join("/"),
      path = bucket + "/" + key;
    if (!bucket.startsWith("alc-")) {
      const upstream = request(
        {
          host: "127.0.0.1",
          port: state.port,
          method: req.method,
          path: req.url,
          headers: req.headers,
        },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      upstream.on("error", () => {
        res.writeHead(503);
        res.end();
      });
      req.pipe(upstream);
      return;
    }
    if (!req.headers.authorization) {
      if (
        req.method !== "PUT" ||
        !key.startsWith("incoming/") ||
        !u.searchParams.has("X-Amz-Signature") ||
        u.searchParams.get("X-Amz-Expires") !== "300" ||
        !req.headers["content-length"] ||
        req.headers.cookie
      ) {
        res.writeHead(403);
        return res.end();
      }
      state.direct++;
    }
    if (req.method === "HEAD") return res.end();
    if (req.method === "PUT") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      files.set(path, Buffer.concat(chunks));
      return res.end();
    }
    if (req.method === "DELETE") {
      if (state.fail) {
        res.writeHead(503);
        return res.end();
      }
      files.delete(path);
      res.writeHead(204);
      return res.end();
    }
    if (u.searchParams.get("list-type") === "2") {
      const prefix = bucket + "/" + (u.searchParams.get("prefix") || "");
      const rows = [...files]
        .filter(([k]) => k.startsWith(prefix))
        .map(
          ([k, b]) =>
            "<Contents><Key>" +
            k.slice(bucket.length + 1) +
            "</Key><Size>" +
            b.length +
            "</Size></Contents>",
        );
      res.setHeader("Content-Type", "application/xml");
      return res.end(
        "<ListBucketResult><IsTruncated>false</IsTruncated>" +
          rows.join("") +
          "</ListBucketResult>",
      );
    }
    let body = files.get(path);
    if (!body) {
      res.writeHead(404);
      return res.end();
    }
    if (req.headers.range) {
      const [start, end] = req.headers.range.slice(6).split("-").map(Number);
      body = body.subarray(start, end + 1);
      res.statusCode = 206;
    }
    res.setHeader("Content-Length", body.length);
    res.end(body);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  return Object.assign(state, {
    url,
    storage: client(url),
    close() {
      server.close();
      server.closeAllConnections();
    },
  });
}
