/**
 * 큰 파일을 끊겨도 이어서 올린다(TUS).
 *
 * 제출물은 200MB 까지 받는다. 그만한 파일을 요청 하나로 보내면 얼마나 갔는지 알 수
 * 없고, 학교 와이파이가 한 번 끊기면 처음부터 다시 보내야 한다. 그래서 6MB 조각으로
 * 나눠 보내고, 끊기면 서버가 받은 자리부터 이어서 보낸다. Supabase Storage 가
 * 이 방식(TUS)을 받는다.
 *
 * 이 파일은 "올리는 일" 만 한다. 누가 어디에 올릴 수 있는지는 보관함의 정책이,
 * 올린 뒤에 제출 기록을 남기는 일은 부른 쪽(lib/demoday/supabase.ts)이 한다.
 */

/** 제출물 보관함이 받는 크기. DB 의 demoday-deliverables 설정(0035)과 같아야 한다. */
export const DELIVERABLE_MAX_BYTES = 200 * 1024 * 1024;

/** "200MB". 화면과 오류 문장이 이 값에서 나온다. 숫자를 한 곳에서만 고치게. */
export const DELIVERABLE_MAX_TEXT = `${Math.round(DELIVERABLE_MAX_BYTES / (1024 * 1024))}MB`;

/** 이보다 작으면 나눠 보낼 것이 없다. 조각 하나의 크기이기도 하다(Storage 가 6MB 로 정해 두었다). */
export const CHUNK_BYTES = 6 * 1024 * 1024;

/** 서버에 남은 올리다 만 조각은 하루 뒤에 지워진다. 그보다 오래된 것은 이어 올리지 않는다. */
const RESUME_WITHIN_MS = 20 * 60 * 60 * 1000;

/**
 * 왜 실패했는가.
 *   size     저장소가 받는 크기를 넘었다
 *   denied   올릴 권한이 없다(팀에 이어지지 않은 계정, 끊긴 로그인)
 *   network  서버에 닿지 못했다. 다시 올리면 멈춘 자리부터 이어진다
 *   aborted  사람이 그만두었다
 *   protocol 그 밖의 거절. 무엇이 틀렸는지 여기서는 알 수 없다
 */
export type UploadFailure = "size" | "denied" | "network" | "aborted" | "protocol";

export class UploadError extends Error {
  kind: UploadFailure;
  /** 실패하기 전까지 서버가 받았다고 답한 크기. 보낸 크기가 아니다 - 보내다 끊긴 조각은 세지 않는다. */
  sent: number;
  status: number | null;
  /** 서버가 이 올리기를 받아 주기는 했는가. 시작도 못 하고 거절당했으면 false. */
  started: boolean;

  constructor(
    kind: UploadFailure,
    sent: number,
    status: number | null,
    detail?: string,
    started = false,
  ) {
    super(detail || kind);
    this.name = "UploadError";
    this.kind = kind;
    this.sent = sent;
    this.status = status;
    this.started = started;
  }
}

/** 서버가 돌려준 상태와 글에서 실패의 종류를 가린다. Storage 는 같은 뜻을 상태로도, 본문으로도 말한다. */
export function classify(status: number | null, body: string): UploadFailure {
  const text = body.toLowerCase();
  if (
    status === 413 ||
    /exceeded the maximum allowed size|maximum size exceeded|payload too large|entity too large/.test(text) ||
    /"statuscode"\s*:\s*"?413/.test(text)
  ) {
    return "size";
  }
  if (
    status === 401 ||
    status === 403 ||
    /row-level security|unauthorized|invalid jwt|jwt expired|not authorized/.test(text)
  ) {
    return "denied";
  }
  if (status === null) return "network";
  return "protocol";
}

type Input = {
  /** 프로젝트 주소(https://<ref>.supabase.co). */
  baseUrl: string;
  /** 공개 키. 게이트웨이가 요청마다 본다. */
  apiKey: string;
  /** 지금 쓸 로그인 토큰. 요청마다 다시 묻는다 - 오래 걸리는 올리기 도중에 토큰이 새로 바뀐다. */
  token: () => Promise<string | null>;
  bucket: string;
  /**
   * 이 올리기가 놓이는 폴더(끝의 "/" 포함). 같은 파일을 다른 칸에 올릴 때 서로의
   * 올리다 만 조각을 이어받지 않게, 이어 올리기는 같은 폴더 안에서만 한다.
   */
  folder: string;
  /** 새로 올릴 때의 파일 이름(폴더 뒤에 붙는다). */
  name: string;
  file: File;
  onProgress?: (sentBytes: number, totalBytes: number) => void;
  signal?: AbortSignal;
};

/**
 * 올린다. 끝나면 실제로 쓰인 경로를 돌려준다.
 *
 * 돌려주는 경로는 넘긴 이름과 다를 수 있다. 앞서 같은 파일을 같은 칸에 올리다
 * 끊긴 적이 있으면 그때의 경로에 이어서 올리기 때문이다. 제출 기록에는 반드시
 * 돌려받은 경로를 적는다.
 */
export async function uploadResumable(input: Input): Promise<{ path: string; resumed: boolean }> {
  const { baseUrl, apiKey, token, bucket, folder, name, file, onProgress, signal } = input;
  if (signal?.aborted) throw new UploadError("aborted", 0, null);

  // 올릴 때만 받는다. 제출물 화면을 여는 것만으로 이 묶음을 내려받게 하지 않는다.
  const tus = await import("tus-js-client");
  const first = await token();
  if (!first) throw new UploadError("denied", 0, 401, "no session");

  let path = `${folder}${name}`;
  /** 서버가 받았다고 답한 크기. */
  let accepted = 0;
  /** 서버가 올리기를 받아 주었는가(주소를 내주었는가). */
  let started = false;
  let resumed = false;

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      fn();
    };

    const upload = new tus.Upload(file, {
      endpoint: `${baseUrl.replace(/\/$/, "")}/storage/v1/upload/resumable`,
      // 끊기면 바로, 3초, 5초, 10초, 20초 뒤에 다시 해 본다. 그래도 안 되면 사람에게 알린다.
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: {
        apikey: apiKey,
        // 같은 경로에 이미 파일이 있으면 덮지 않는다. 제출물은 지우거나 바꾸지 못하는 기록이다.
        "x-upsert": "false",
      },
      /*
         로그인 토큰은 요청마다 여기서 한 번만 싣는다. headers 에도 적어 두면 브라우저가
         두 값을 이어 붙여 보내고("Bearer a, Bearer b") 서버는 그것을 읽지 못한다.
         요청마다 다시 묻는 것은, 오래 걸리는 올리기 도중에 토큰이 새로 바뀌기 때문이다.
      */
      onBeforeRequest: async (req) => {
        const now = (await token()) ?? first;
        req.setHeader("authorization", `Bearer ${now}`);
      },
      uploadDataDuringCreation: true,
      // 다 올린 뒤에는 "이어 올릴 것" 을 지운다. 남겨 두면 같은 파일을 다시 올릴 때 이미 끝난 것으로 본다.
      removeFingerprintOnSuccess: true,
      // 파일만이 아니라 놓일 폴더까지 넣는다. 같은 파일이라도 칸이 다르면 다른 올리기다.
      fingerprint: async () =>
        ["dd-upload", bucket, folder, file.name, file.type, file.size, file.lastModified].join("::"),
      metadata: {
        bucketName: bucket,
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      // 6MB 로 정해져 있다. 다른 값이면 Storage 가 받지 않는다.
      chunkSize: CHUNK_BYTES,
      onShouldRetry: (error) => {
        const status = error.originalResponse?.getStatus() ?? null;
        // 닿지 못했거나 서버가 잠깐 못 받은 것만 다시 한다. 거절(크기, 권한)은 몇 번을 해도 같다.
        return status === null || status >= 500 || status === 409 || status === 423 || status === 429;
      },
      onProgress: (bytesSent, bytesTotal) => {
        onProgress?.(bytesSent, bytesTotal);
      },
      onChunkComplete: (_size, bytesAccepted) => {
        accepted = bytesAccepted;
      },
      onUploadUrlAvailable: () => {
        started = true;
      },
      onError: (error) => {
        const response = (error as { originalResponse?: { getStatus(): number; getBody(): string } | null })
          .originalResponse;
        const status = response ? response.getStatus() : null;
        const body = response ? response.getBody() || "" : "";
        const kind = classify(status, `${body} ${error.message}`);
        /*
           거절당한 올리기는 서버에 남은 조각과 "이어 올릴 것" 을 함께 지운다. 남겨 두면
           다음에 눌렀을 때 같은 거절을 그대로 이어받는다. 연결이 끊긴 것은 남겨 둔다 -
           그것이 이어 올리기다.
        */
        const clean = kind === "network" ? Promise.resolve() : upload.abort(true).catch(() => undefined);
        void clean.then(() =>
          finish(() => reject(new UploadError(kind, accepted, status, body || error.message, started))),
        );
      },
      onSuccess: () => {
        onProgress?.(file.size, file.size);
        finish(() => resolve({ path, resumed }));
      },
    });

    function onAbort() {
      // 서버에 올라간 조각도 지운다. 그만둔 올리기를 다음에 이어받지 않게.
      void upload
        .abort(true)
        .catch(() => undefined)
        .then(() => finish(() => reject(new UploadError("aborted", accepted, null, undefined, started))));
    }
    signal?.addEventListener("abort", onAbort);

    upload
      .findPreviousUploads()
      .then((found) => {
        const usable = found
          .filter(
            (p) =>
              p.metadata?.bucketName === bucket &&
              typeof p.metadata?.objectName === "string" &&
              p.metadata.objectName.startsWith(folder) &&
              Date.now() - new Date(p.creationTime).getTime() < RESUME_WITHIN_MS,
          )
          .sort((a, b) => new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime())[0];
        if (usable) {
          /*
             그때의 경로를 그대로 쓴다. 서버가 그 조각을 이미 지웠으면 라이브러리가 새로
             올리기를 시작하는데, 그때도 같은 경로로 가야 돌려주는 경로가 틀리지 않는다.
          */
          path = usable.metadata.objectName;
          upload.options.metadata = { ...upload.options.metadata, objectName: path };
          upload.resumeFromPreviousUpload(usable);
          resumed = true;
        }
        if (signal?.aborted) return onAbort();
        upload.start();
      })
      .catch(() => {
        // 이어 올릴 것을 찾지 못해도(저장소를 못 쓰는 브라우저) 새로 올리면 된다.
        if (signal?.aborted) return onAbort();
        upload.start();
      });
  });
}
