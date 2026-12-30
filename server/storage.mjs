import { digest } from "./postgres.mjs";

export const mediaBucket = "alc-private",
  ledgerBucket = "alc-ledger";
export const marker = (kind, value) => "deleted/" + kind + "/" + digest(value);
export function connection(env = process.env) {
  const endpoint = env.SUPABASE_S3_ENDPOINT;
  if (
    !/^https:\/\/[a-z0-9]+\.(storage\.)?supabase\.co\/storage\/v1\/s3\/?$/.test(
      endpoint,
    ) ||
    !env.SUPABASE_S3_REGION ||
    !env.SUPABASE_S3_ACCESS_KEY_ID ||
    !env.SUPABASE_S3_SECRET_ACCESS_KEY
  )
    throw Error("Missing private Storage configuration");
  return objects(
    ({ S3Client }) =>
      new S3Client({
        endpoint,
        region: env.SUPABASE_S3_REGION,
        credentials: {
          accessKeyId: env.SUPABASE_S3_ACCESS_KEY_ID,
          secretAccessKey: env.SUPABASE_S3_SECRET_ACCESS_KEY,
        },
        forcePathStyle: true,
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
        maxAttempts: 2,
      }),
  );
}
export function objects(clientOrFactory) {
  // Validate the configuration at startup, but load the SDK only when an
  // operation actually needs private storage. Share the client across calls.
  let connection;
  const connect = () => {
    connection ??= import("@aws-sdk/client-s3").then((sdk) => ({
      sdk,
      client:
        typeof clientOrFactory === "function"
          ? clientOrFactory(sdk)
          : clientOrFactory,
    }));
    return connection;
  };
  async function send(command) {
    const { client, sdk } = await connect();
    return client.send(command(sdk), {
      abortSignal: AbortSignal.timeout(15000),
    });
  }
  async function put(
    Key,
    Body,
    ContentType = "application/octet-stream",
    Bucket = mediaBucket,
  ) {
    await send(
      ({ PutObjectCommand }) =>
        new PutObjectCommand({
          Bucket,
          Key,
          Body,
          ContentType,
          CacheControl: "private, no-store",
        }),
    );
  }
  async function read(Key, expected, range, Bucket = mediaBucket) {
    const result = await send(
      ({ GetObjectCommand }) =>
        new GetObjectCommand({ Bucket, Key, Range: range }),
    );
    if (result.ContentLength !== expected) {
      result.Body.destroy();
      throw Error("Unexpected object size");
    }
    const bytes = Buffer.from(await result.Body.transformToByteArray());
    if (bytes.length !== expected) throw Error("Incomplete object");
    return bytes;
  }
  async function sign(key, mime, size) {
    const [{ client, sdk }, { getSignedUrl }] = await Promise.all([
      connect(),
      import("@aws-sdk/s3-request-presigner"),
    ]);
    const url = await getSignedUrl(
      client,
      new sdk.PutObjectCommand({
        Bucket: mediaBucket,
        Key: "incoming/" + key,
        ContentType: mime,
        ContentLength: size,
      }),
      {
        expiresIn: 300,
        signableHeaders: new Set(["content-type", "content-length"]),
      },
    );
    const signed =
      new URL(url).searchParams.get("X-Amz-SignedHeaders")?.split(";") || [];
    if (!signed.includes("content-length") || !signed.includes("content-type"))
      throw Error("Incomplete upload signature");
    return url;
  }
  async function* list(Bucket, Prefix = "") {
    let ContinuationToken;
    do {
      const page = await send(
        ({ ListObjectsV2Command }) =>
          new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }),
      );
      yield* page.Contents || [];
      ContinuationToken = page.NextContinuationToken;
    } while (ContinuationToken);
  }
  return {
    sign,
    put,
    read,
    list,
    remove: (Key) =>
      send(
        ({ DeleteObjectCommand }) =>
          new DeleteObjectCommand({ Bucket: mediaBucket, Key }),
      ),
    record: (kind, value) =>
      put(
        marker(kind, value),
        Buffer.from("1"),
        "application/octet-stream",
        ledgerBucket,
      ),
    check: () =>
      Promise.all(
        [mediaBucket, ledgerBucket].map((Bucket) =>
          send(({ HeadBucketCommand }) => new HeadBucketCommand({ Bucket })),
        ),
      ),
  };
}
