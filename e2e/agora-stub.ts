/**
 * Stands in for Agora's video in the browser tests (see next.config.ts), so
 * they never join a real channel. The host is on air at once, and the browser
 * "refuses" to play sound until it's asked again.
 */
type Listener = (...args: unknown[]) => void;

const fake = (box: HTMLElement, text: string) => {
  const video = document.createElement("div");
  video.textContent = text;
  video.style.cssText = "height:100%;background:#345;display:grid;place-items:center";
  box.replaceChildren(video);
};

const AgoraRTC = {
  onAutoplayFailed: undefined as (() => void) | undefined,
  setLogLevel() {},
  disableLogUpload() {},
  /** Set window.noCamera to refuse the camera. */
  async createMicrophoneAndCameraTracks() {
    if ("noCamera" in window) throw { code: "PERMISSION_DENIED" };
    let facing = "user";
    return [
      { setMuted: async () => {}, close() {} },
      {
        play: (box: HTMLElement) => fake(box, `My camera (${facing})`),
        setDevice: async (d: { facingMode: string }) => void (facing = d.facingMode),
        close() {},
      },
    ];
  },
  createClient() {
    const on: Record<string, Listener> = {};
    let asked = 0;
    const host = {
      uid: 1001,
      videoTrack: {
        play(box: HTMLElement) {
          fake(box, "Fake video");
        },
      },
      audioTrack: {
        play() {
          if (asked++ === 0) AgoraRTC.onAutoplayFailed?.();
        },
      },
    };
    return {
      on: (event: string, listener: Listener) => (on[event] = listener),
      removeAllListeners: () => Object.keys(on).forEach((k) => delete on[k]),
      setClientRole: async () => {},
      subscribe: async () => {},
      renewToken: async () => {},
      publish: async () => {},
      leave: async () => {},
      join: async () => {
        setTimeout(() => {
          on["user-published"]?.(host, "video");
          on["user-published"]?.(host, "audio");
        }, 100);
      },
    };
  },
};
export default AgoraRTC;
