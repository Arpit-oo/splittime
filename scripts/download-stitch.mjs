import { mkdir, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { URL } from "node:url";

function getArg(flag, fallback = "") {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return fallback;
  return process.argv[idx + 1] ?? fallback;
}

function getPositional(index, fallback = "") {
  const args = process.argv.slice(2);
  return args[index] ?? fallback;
}

function sanitize(value) {
  return String(value).replace(/[^a-zA-Z0-9-_]/g, "_");
}

async function downloadFile(url, targetPath, auth) {
  const buffer = await requestWithRedirects(url, 0, auth);
  await writeFile(targetPath, buffer);
}

function requestOnce(url, auth) {
  const parsed = new URL(url);
  const client = parsed.protocol === "https:" ? https : http;
  const headers = {
    "User-Agent": "timesplit-stitch-downloader/1.0",
  };

  if (auth.cookie) {
    headers.Cookie = auth.cookie;
  }
  if (auth.bearer) {
    headers.Authorization = `Bearer ${auth.bearer}`;
  }

  return new Promise((resolve, reject) => {
    const req = client.request(
      parsed,
      {
        method: "GET",
        headers,
        rejectUnauthorized: false,
      },
      (res) => {
        const statusCode = res.statusCode ?? 0;
        const location = res.headers.location;

        if (statusCode >= 300 && statusCode < 400 && location) {
          const nextUrl = new URL(location, parsed).toString();
          res.resume();
          resolve({ redirect: nextUrl, statusCode });
          return;
        }

        if (statusCode < 200 || statusCode >= 300) {
          res.resume();
          reject(new Error(`Download failed (${statusCode}) for ${url}`));
          return;
        }

        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => resolve({ data: Buffer.concat(chunks) }));
      }
    );

    req.on("error", reject);
    req.end();
  });
}

async function requestWithRedirects(url, depth, auth) {
  if (depth > 8) {
    throw new Error(
      `Too many redirects for ${url}. This usually means Stitch requires authentication. Pass --cookie or --bearer.`
    );
  }

  const result = await requestOnce(url, auth);
  if (result.redirect) {
    return requestWithRedirects(result.redirect, depth + 1, auth);
  }

  return result.data;
}

function parseFormatsAndOutDir(argvTail) {
  const supported = new Set(["html", "png", "jpeg", "jpg", "webp", "pdf"]);
  if (argvTail.length === 0) {
    return { formatsRaw: "html,png", outDirArg: "../stitch_exports" };
  }

  if (argvTail.length === 1) {
    return {
      formatsRaw: argvTail[0],
      outDirArg: "../stitch_exports",
    };
  }

  const maybeFormats = [];
  let i = 0;
  while (i < argvTail.length) {
    const token = String(argvTail[i]).toLowerCase();
    if (supported.has(token) || token.includes(",")) {
      maybeFormats.push(token);
      i += 1;
      continue;
    }
    break;
  }

  if (maybeFormats.length === 0) {
    return {
      formatsRaw: "html,png",
      outDirArg: argvTail.join(" "),
    };
  }

  const outDirArg = argvTail.slice(i).join(" ") || "../stitch_exports";
  return {
    formatsRaw: maybeFormats.join(","),
    outDirArg,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const projectId = getArg("--project") || getPositional(0);
  const screenId = getArg("--screen") || getPositional(1);
  const tailArgs = args.slice(2);
  const fallbackTail = parseFormatsAndOutDir(tailArgs);
  const formatsRaw = getArg("--formats", "") || fallbackTail.formatsRaw;
  const outDirArg = getArg("--outDir", "") || fallbackTail.outDirArg;
  const cookie = getArg("--cookie", "");
  const bearer = getArg("--bearer", "");

  if (!projectId || !screenId) {
    console.error(
      "Usage: npm run stitch:download -- --project <projectId> --screen <screenId> [--formats html,png] [--outDir ../stitch_exports]"
    );
    process.exit(1);
  }

  const formats = formatsRaw
    .split(",")
    .map((f) => f.trim().toLowerCase())
    .filter(Boolean);

  if (formats.length === 0) {
    throw new Error("No valid formats provided. Use --formats html,png or similar.");
  }

  const outDir = path.resolve(process.cwd(), outDirArg);
  await mkdir(outDir, { recursive: true });
  const auth = { cookie, bearer };

  const safeProject = sanitize(projectId);
  const safeScreen = sanitize(screenId);

  for (const format of formats) {
    const url = `https://www.stitch.design/projects/${projectId}/screens/${screenId}/export?format=${format}`;
    const fileName = `${safeProject}-${safeScreen}.${format}`;
    const targetPath = path.join(outDir, fileName);

    await downloadFile(url, targetPath, auth);
    console.log(`Downloaded ${format.toUpperCase()}: ${targetPath}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
