/**
 * Stands in for Agora's video in the browser tests (see next.config.ts), so
 * they never join a real channel. The host is on air at once, and the browser
 * "refuses" to play sound until it's asked again.
 */
type Listener = (...args: unknown[]) => void;

const AgoraRTC = {
  onAutoplayFailed: undefined as (() => void) | undefined,
  setLogLevel() {},
  disableLogUpload() {},
  createClient() {
    const on: Record<string, Listener> = {};
    let asked = 0;
    const host = {
      uid: 1001,
      videoTrack: {
        play(box: HTMLElement) {
          const video = document.createElement("div");
          video.textContent = "Fake video";
          video.style.cssText = "height:100%;background:#345;display:grid;place-items:center";
          box.append(video);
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
